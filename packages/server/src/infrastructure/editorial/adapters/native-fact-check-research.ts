import { createAnthropic } from "@ai-sdk/anthropic";
import { createGoogle } from "@ai-sdk/google";
import { createXai } from "@ai-sdk/xai";
import type { LanguageModel, ToolSet } from "ai";
import { AiSdkTextModelExecutor } from "./model-execution/ai-sdk-text-model-executor.js";
import { AI_PROVIDER, type AiProvider } from "@skladno/shared";

import { EDITORIAL_ENGINE_ERROR } from "../../../application/editorial/engine/editorial-engine-errors.js";
import { EditorialEngineError } from "../../../application/editorial/engine/editorial-engine-error.js";
import type { FactCheckProvider } from "../models/fact-check-provider.js";
import { isAcceptedFinish } from "./ai-sdk-provider.js";
import { AssistantInstructionSource } from "../../instructions/assistant-instruction-source.js";


export function createNativeFactCheckResearch(
    provider: AiProvider,
    apiKey: string,
    model: LanguageModel,
    instructionSource = new AssistantInstructionSource(),
): FactCheckProvider["researchClaims"] | undefined {
    if (provider === AI_PROVIDER.ANTHROPIC) {
        const tool = createAnthropic({ apiKey }).tools.webSearch_20250305({ maxUses: 3 });
        const executor = new AiSdkTextModelExecutor(model, undefined, { tools: { web_search: tool } as ToolSet });
        return (claims, instructions, signal) => researchClaims(claims, async (claim) => executor.generate({
            signal,
            system: instructions,
            prompt: createResearchPrompt(claim, instructionSource),
        }));
    }

    if (provider === AI_PROVIDER.GOOGLE) {
        const tool = createGoogle({ apiKey }).tools.googleSearch({});
        const executor = new AiSdkTextModelExecutor(model, undefined, { tools: { web_search: tool } as ToolSet });
        return (claims, instructions, signal) => researchClaims(claims, async (claim) => executor.generate({
            signal,
            system: instructions,
            prompt: createResearchPrompt(claim, instructionSource),
        }));
    }

    if (provider === AI_PROVIDER.XAI) {
        const tool = createXai({ apiKey }).tools.webSearch();
        const executor = new AiSdkTextModelExecutor(model, undefined, { tools: { web_search: tool } as ToolSet });
        return (claims, instructions, signal) => researchClaims(claims, async (claim) => executor.generate({
            signal,
            system: instructions,
            prompt: createResearchPrompt(claim, instructionSource),
        }));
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
            throw new EditorialEngineError(EDITORIAL_ENGINE_ERROR.INVALID_OUTPUT, EDITORIAL_ENGINE_ERROR.INVALID_OUTPUT);

        results.push({ claim, evidence: result.text, sources: result.sources });
    }

    return results;
}
