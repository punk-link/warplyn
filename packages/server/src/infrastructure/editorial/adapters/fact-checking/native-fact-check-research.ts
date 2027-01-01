import { createAnthropic } from "@ai-sdk/anthropic";
import { createGoogle } from "@ai-sdk/google";
import { createXai } from "@ai-sdk/xai";
import type { LanguageModel, ToolSet } from "ai";
import { AiSdkTextModelExecutor } from "../../../model-execution/invocation/ai-sdk-text-model-executor.js";
import { AI_PROVIDER, defaultModelExecutionPolicy, type AiProvider, type ModelExecutionPolicy } from "@skladno/shared";

import { MODEL_EXECUTION_ERROR } from "../../../../application/model-execution/errors/model-execution-errors.js";
import { ModelExecutionError } from "../../../../application/model-execution/errors/model-execution-error.js";
import type { FactCheckProvider } from "./fact-check-provider.js";
import { isAcceptedFinish } from "../../../model-execution/providers/ai-sdk-provider.js";
import { AssistantInstructionSource } from "../../../instructions/assistant-instruction-source.js";
import { factCheckLimits } from "../../../../application/editorial/fact-checking/fact-check-limits.js";


export function createNativeFactCheckResearch(
    provider: AiProvider,
    apiKey: string,
    model: LanguageModel,
    executionPolicy: ModelExecutionPolicy = defaultModelExecutionPolicy,
    instructionSource = new AssistantInstructionSource(),
): FactCheckProvider["researchClaims"] | undefined {
    if (provider === AI_PROVIDER.ANTHROPIC) {
        const tool = createAnthropic({ apiKey }).tools.webSearch_20250305({ maxUses: factCheckLimits.maxNativeSearchUses });
        const executor = new AiSdkTextModelExecutor(model, undefined, { tools: { web_search: tool } as ToolSet }, executionPolicy);
        return (claims, instructions, signal) => researchClaims(
            claims,
            async (claim) => executor.generate(
                {
                    signal,
                    system: instructions,
                    prompt: createResearchPrompt(claim, instructionSource),
                }
            )
        );
    }

    if (provider === AI_PROVIDER.GOOGLE) {
        const tool = createGoogle({ apiKey }).tools.googleSearch({});
        const executor = new AiSdkTextModelExecutor(model, undefined, { tools: { web_search: tool } as ToolSet }, executionPolicy);
        return (claims, instructions, signal) => researchClaims(
            claims,
            async (claim) => executor.generate(
                {
                    signal,
                    system: instructions,
                    prompt: createResearchPrompt(claim, instructionSource),
                }
            )
        );
    }

    if (provider === AI_PROVIDER.XAI) {
        const tool = createXai({ apiKey }).tools.webSearch();
        const executor = new AiSdkTextModelExecutor(model, undefined, { tools: { web_search: tool } as ToolSet }, executionPolicy);
        return (claims, instructions, signal) => researchClaims(
            claims,
            async (claim) => executor.generate(
                {
                    signal,
                    system: instructions,
                    prompt: createResearchPrompt(claim, instructionSource),
                }
            )
        );
    }

    return undefined;
}


function createResearchPrompt(claim: string, instructionSource: AssistantInstructionSource): string {
    return instructionSource.render("fact-check.native-research-user", { claim }).text;
}


async function researchClaims(
    claims: { claim: string }[],
    research: (claim: string) => Promise<{ text: string; sources: unknown; finishReason: string }>,
) {
    const results = [];
    for (const { claim } of claims) {
        const result = await research(claim);
        if (!isAcceptedFinish(result.finishReason))
            throw new ModelExecutionError(MODEL_EXECUTION_ERROR.INVALID_OUTPUT, MODEL_EXECUTION_ERROR.INVALID_OUTPUT);

        results.push({ claim, evidence: result.text, sources: result.sources });
    }

    return results;
}
