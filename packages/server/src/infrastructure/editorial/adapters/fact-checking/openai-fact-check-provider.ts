import { randomUUID } from "node:crypto";
import { AiSdkTextModelExecutor } from "../../../model-execution/invocation/ai-sdk-text-model-executor.js";
import { AiSdkStructuredModelExecutor } from "../../../model-execution/invocation/ai-sdk-structured-model-executor.js";
import type { createOpenAI } from "@ai-sdk/openai";
import { defaultModelExecutionPolicy, type ModelExecutionPolicy } from "@skladno/shared";
import { z } from "zod";

import { MODEL_EXECUTION_ERROR } from "../../../../application/model-execution/errors/model-execution-errors.js";
import { ModelExecutionError } from "../../../../application/model-execution/errors/model-execution-error.js";
import { isAcceptedFinish } from "../../../model-execution/providers/ai-sdk-provider.js";
import { createFactCheckClaimPrompt } from "./fact-check-claim-prompt.js";
import { getOpenAiResponsesProviderOptions } from "../../../model-execution/providers/openai-responses.js";
import type { FactCheckResearch } from "./fact-check-research.js";
import type { FactCheckFindingDraft } from "./fact-check-finding-draft.js";
import type { FactCheckProvider } from "./fact-check-provider.js";
import { claimSchema, findingSchema } from "./fact-check-schemas.js";
import { AssistantInstructionSource } from "../../../instructions/assistant-instruction-source.js";
import { factCheckLimits } from "../../../../application/editorial/fact-checking/fact-check-limits.js";


interface OpenAIFactCheckProviderOptions {
    client: ReturnType<typeof createOpenAI>;
    model: string;
    executionPolicy?: ModelExecutionPolicy;
    providerOptions: (previousResponseId?: string) => ReturnType<typeof getOpenAiResponsesProviderOptions>;
}


export function createOpenAIFactCheckProvider(
    { client, model, providerOptions, executionPolicy }: OpenAIFactCheckProviderOptions,
    instructionSource = new AssistantInstructionSource(),
): FactCheckProvider {
    return {
        researchStage: "openai_web_research",
        extractClaims: (article, instructions, signal, previousFindings) => extractClaims(
            article,
            instructions,
            signal,
            previousFindings ?? [],
            client,
            model,
            providerOptions,
            instructionSource,
            executionPolicy,
        ),
        researchClaims: (claims, instructions, signal) => researchClaims(
            claims,
            instructions,
            signal,
            client,
            model,
            providerOptions,
            instructionSource,
            executionPolicy,
        ),
        evaluateClaims: (research, instructions, signal) => evaluateClaims(
            research,
            instructions,
            signal,
            client,
            model,
            providerOptions,
            instructionSource,
            executionPolicy,
        ),
    };
}


async function extractClaims(
    article: string,
    instructions: string,
    signal: AbortSignal,
    previousFindings: { claim: string }[],
    client: OpenAIFactCheckProviderOptions["client"],
    model: string,
    providerOptions: OpenAIFactCheckProviderOptions["providerOptions"],
    instructionSource: AssistantInstructionSource,
    executionPolicy: ModelExecutionPolicy = defaultModelExecutionPolicy,
): Promise<{ responseId: string; claims: { claim: string }[] }> {
    const executor = new AiSdkStructuredModelExecutor(client.responses(model), providerOptions(), undefined, executionPolicy);
    const result = await executor.generate(
        {
            signal,
            system: instructions,
            prompt: createFactCheckClaimPrompt(article, previousFindings, instructionSource),
            schema: z.object({ claims: z.array(claimSchema).max(factCheckLimits.maxNewClaims + previousFindings.length) }),
        }
    );
    if (!result.output || !isAcceptedFinish(result.finishReason))
        throw new ModelExecutionError(MODEL_EXECUTION_ERROR.INVALID_OUTPUT, MODEL_EXECUTION_ERROR.INVALID_OUTPUT);

    return { responseId: randomUUID(), claims: result.output.claims };
}


async function researchClaims(
    claims: { claim: string }[],
    instructions: string,
    signal: AbortSignal,
    client: OpenAIFactCheckProviderOptions["client"],
    model: string,
    providerOptions: OpenAIFactCheckProviderOptions["providerOptions"],
    instructionSource: AssistantInstructionSource,
    executionPolicy: ModelExecutionPolicy = defaultModelExecutionPolicy,
): Promise<FactCheckResearch[]> {
    const research: FactCheckResearch[] = [];
    for (const { claim } of claims) {
        const executor = new AiSdkTextModelExecutor(
            client.responses(model),
            providerOptions(),
            {
                tools: { web_search: client.tools.webSearch({ externalWebAccess: true, searchContextSize: "high" }) },
                toolChoice: { type: "tool", toolName: "web_search" },
            },
            executionPolicy
        );
        const result = await executor.generate(
            {
                signal,
                system: instructions,
                prompt: instructionSource.render("fact-check.openai-research-user", { claim }).text,
            }
        );

        if (!isAcceptedFinish(result.finishReason))
            throw new ModelExecutionError(MODEL_EXECUTION_ERROR.INVALID_OUTPUT, MODEL_EXECUTION_ERROR.INVALID_OUTPUT);

        research.push({ claim, evidence: result.text, sources: result.sources });
    }

    return research;
}


async function evaluateClaims(
    research: FactCheckResearch[],
    instructions: string,
    signal: AbortSignal,
    client: OpenAIFactCheckProviderOptions["client"],
    model: string,
    providerOptions: OpenAIFactCheckProviderOptions["providerOptions"],
    instructionSource: AssistantInstructionSource,
    executionPolicy: ModelExecutionPolicy = defaultModelExecutionPolicy,
): Promise<{ responseId: string; findings: FactCheckFindingDraft[] }> {
    const executor = new AiSdkStructuredModelExecutor(client.responses(model), providerOptions(), undefined, executionPolicy);
    const result = await executor.generate(
        {
            signal,
            system: instructions,
            prompt: instructionSource.render(
                "fact-check.openai-evidence-user",
                {
                    researchEvidence: JSON.stringify(research),
                }
            ).text,
            schema: z.object({ findings: z.array(findingSchema) }),
        }
    );
    if (!result.output || !isAcceptedFinish(result.finishReason))
        throw new ModelExecutionError(MODEL_EXECUTION_ERROR.INVALID_OUTPUT, MODEL_EXECUTION_ERROR.INVALID_OUTPUT);

    return { responseId: randomUUID(), findings: result.output.findings };
}
