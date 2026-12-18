import { randomUUID } from "node:crypto";
import { AiSdkTextModelExecutor } from "./model-execution/ai-sdk-text-model-executor.js";
import { AiSdkStructuredModelExecutor } from "./model-execution/ai-sdk-structured-model-executor.js";
import type { createOpenAI } from "@ai-sdk/openai";
import { z } from "zod";

import { EDITORIAL_ENGINE_ERROR } from "../../../application/editorial/engine/editorial-engine-errors.js";
import { EditorialEngineError } from "../../../application/editorial/engine/editorial-engine-error.js";
import { isAcceptedFinish } from "./ai-sdk-provider.js";
import { createFactCheckClaimPrompt } from "./fact-check-claim-prompt.js";
import { getOpenAiResponsesProviderOptions } from "./openai-responses.js";
import type { FactCheckResearch } from "../models/fact-check-research.js";
import type { FactCheckFindingDraft } from "../models/fact-check-finding-draft.js";
import type { FactCheckProvider } from "../models/fact-check-provider.js";
import { claimSchema, findingSchema } from "../models/fact-check-schemas.js";


interface OpenAIFactCheckProviderOptions {
    client: ReturnType<typeof createOpenAI>;
    model: string;
    providerOptions: (previousResponseId?: string) => ReturnType<typeof getOpenAiResponsesProviderOptions>;
}


export function createOpenAIFactCheckProvider({ client, model, providerOptions }: OpenAIFactCheckProviderOptions): FactCheckProvider {
    return {
        researchStage: "openai_web_research",
        extractClaims: (article, instructions, signal, previousFindings) => extractClaims(article, instructions, signal, previousFindings ?? [], client, model, providerOptions),
        researchClaims: (claims, instructions, signal) => researchClaims(claims, instructions, signal, client, model, providerOptions),
        evaluateClaims: (research, instructions, signal) => evaluateClaims(research, instructions, signal, client, model, providerOptions),
    };
}


async function extractClaims(article: string, instructions: string, signal: AbortSignal, previousFindings: { claim: string }[], client: OpenAIFactCheckProviderOptions["client"], model: string, providerOptions: OpenAIFactCheckProviderOptions["providerOptions"]): Promise<{ responseId: string; claims: { claim: string }[] }> {
    const executor = new AiSdkStructuredModelExecutor(client.responses(model), providerOptions());
    const result = await executor.generate({
        signal,
        system: instructions,
        prompt: createFactCheckClaimPrompt(article, previousFindings),
        schema: z.object({ claims: z.array(claimSchema).max(12 + previousFindings.length) }),
    });
    if (!result.output || !isAcceptedFinish(result.finishReason))
        throw new EditorialEngineError(EDITORIAL_ENGINE_ERROR.INVALID_OUTPUT, EDITORIAL_ENGINE_ERROR.INVALID_OUTPUT);

    return { responseId: randomUUID(), claims: result.output.claims };
}


async function researchClaims(claims: { claim: string }[], instructions: string, signal: AbortSignal, client: OpenAIFactCheckProviderOptions["client"], model: string, providerOptions: OpenAIFactCheckProviderOptions["providerOptions"]): Promise<FactCheckResearch[]> {
    const research: FactCheckResearch[] = [];
    for (const { claim } of claims) {
        const executor = new AiSdkTextModelExecutor(client.responses(model), providerOptions(), {
            tools: { web_search: client.tools.webSearch({ externalWebAccess: true, searchContextSize: "high" }) },
            toolChoice: { type: "tool", toolName: "web_search" },
        });
        const result = await executor.generate({
            signal,
            system: instructions,
            prompt: `Phase: web research\n\nClaim:\n${claim}`,
        });

        if (!isAcceptedFinish(result.finishReason))
            throw new EditorialEngineError(EDITORIAL_ENGINE_ERROR.INVALID_OUTPUT, EDITORIAL_ENGINE_ERROR.INVALID_OUTPUT);

        research.push({ claim, evidence: result.text, sources: result.sources });
    }

    return research;
}


async function evaluateClaims(research: FactCheckResearch[], instructions: string, signal: AbortSignal, client: OpenAIFactCheckProviderOptions["client"], model: string, providerOptions: OpenAIFactCheckProviderOptions["providerOptions"]): Promise<{ responseId: string; findings: FactCheckFindingDraft[] }> {
    const executor = new AiSdkStructuredModelExecutor(client.responses(model), providerOptions());
    const result = await executor.generate({
        signal,
        system: instructions,
        prompt: `Phase: evidence evaluation\n\nResearch evidence:\n${JSON.stringify(research)}`,
        schema: z.object({ findings: z.array(findingSchema) }),
    });
    if (!result.output || !isAcceptedFinish(result.finishReason))
        throw new EditorialEngineError(EDITORIAL_ENGINE_ERROR.INVALID_OUTPUT, EDITORIAL_ENGINE_ERROR.INVALID_OUTPUT);

    return { responseId: randomUUID(), findings: result.output.findings };
}
