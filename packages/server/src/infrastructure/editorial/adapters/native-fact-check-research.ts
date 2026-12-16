import { createAnthropic } from "@ai-sdk/anthropic";
import { createGoogle } from "@ai-sdk/google";
import { createXai } from "@ai-sdk/xai";
import { generateText, type LanguageModel, type ToolSet } from "ai";
import { AI_PROVIDER, type AiProvider } from "@skladno/shared";

import { EDITORIAL_ENGINE_ERROR } from "../../../application/editorial/engine/editorial-engine-errors.js";
import { EditorialEngineError } from "../../../application/editorial/engine/editorial-engine-error.js";
import type { FactCheckProvider } from "../models/fact-check-provider.js";
import { createAiSdkGenerationOptions, isAcceptedFinish } from "./ai-sdk-provider.js";


export function createNativeFactCheckResearch(
    provider: AiProvider,
    apiKey: string,
    model: LanguageModel,
): FactCheckProvider["researchClaims"] | undefined {
    if (provider === AI_PROVIDER.ANTHROPIC) {
        const tool = createAnthropic({ apiKey }).tools.webSearch_20250305({ maxUses: 3 });
        return (claims, instructions, signal) => researchClaims(claims, async (claim) => generateText({
            ...createAiSdkGenerationOptions({ model, signal }),
            system: instructions,
            prompt: createResearchPrompt(claim),
            tools: { web_search: tool } as ToolSet,
        }));
    }

    if (provider === AI_PROVIDER.GOOGLE) {
        const tool = createGoogle({ apiKey }).tools.googleSearch({});
        return (claims, instructions, signal) => researchClaims(claims, async (claim) => generateText({
            ...createAiSdkGenerationOptions({ model, signal }),
            system: instructions,
            prompt: createResearchPrompt(claim),
            tools: { web_search: tool } as ToolSet,
        }));
    }

    if (provider === AI_PROVIDER.XAI) {
        const tool = createXai({ apiKey }).tools.webSearch();
        return (claims, instructions, signal) => researchClaims(claims, async (claim) => generateText({
            ...createAiSdkGenerationOptions({ model, signal }),
            system: instructions,
            prompt: createResearchPrompt(claim),
            tools: { web_search: tool } as ToolSet,
        }));
    }

    return undefined;
}


function createResearchPrompt(claim: string): string {
    return `Research this claim and identify dated sources:\n${claim}`;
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
