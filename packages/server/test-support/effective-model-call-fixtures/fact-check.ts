import { createOpenAI } from "@ai-sdk/openai";
import { AI_PROVIDER, type AiProvider } from "@skladno/shared";
import { MockLanguageModelV3 } from "ai/test";

import { createFactClaimMatcher } from "../../src/infrastructure/editorial/adapters/fact-checking/fact-claim-matcher.js";
import { createOpenAIFactCheckProvider } from "../../src/infrastructure/editorial/adapters/fact-checking/openai-fact-check-provider.js";
import { createSourcedFactCheckProvider } from "../../src/infrastructure/editorial/adapters/fact-checking/sourced-fact-check-provider.js";
import { createNativeFactCheckResearch } from "../../src/infrastructure/editorial/adapters/fact-checking/native-fact-check-research.js";
import { generated, projectCall } from "../effective-model-call-fixture-utils.js";


const instructions = "Synthetic Fact Check instructions.";
const claim = { claim: "The synthetic garden opened in 2020." };


export async function captureFactCheckCalls() {
    return {
        sourcedProvider: await captureSourcedProviderCalls(),
        openAiProvider: await captureOpenAiProviderCalls(),
        nativeProviderResearch: {
            anthropic: await captureNativeResearch(AI_PROVIDER.ANTHROPIC),
            google: await captureNativeResearch(AI_PROVIDER.GOOGLE),
            xai: await captureNativeResearch(AI_PROVIDER.XAI),
        },
    };
}


async function captureSourcedProviderCalls() {
    const model = new MockLanguageModelV3(
        {
            doGenerate: [
                generated('{"claims":[{"claim":"The synthetic garden opened in 2020."}]}'),
                generated('{"findings":[]}'),
                generated('{"matches":[{"claimIndex":0,"factId":"finding-synthetic"}]}'),
            ],
        }
    );
    const provider = createSourcedFactCheckProvider(
        model,
        async (claims) => claims.map(
            ({ claim: factClaim }) => ({
                claim: factClaim,
                evidence: "Synthetic evidence.",
                sources: [],
            })
        )
    );
    const signal = new AbortController().signal;
    await provider.extractClaims("Synthetic Article claim.", instructions, signal, []);
    await provider.evaluateClaims([{ ...claim, evidence: "Synthetic evidence.", sources: [] }], instructions, signal);
    await createFactClaimMatcher(model)([claim.claim], [{ factId: "finding-synthetic", claim: claim.claim }], signal);

    return model.doGenerateCalls.map(projectCall);
}


async function captureOpenAiProviderCalls() {
    const signal = new AbortController().signal;
    const openAiResearchModel = new MockLanguageModelV3(
        {
            doGenerate: [
                generated('{"claims":[{"claim":"The synthetic garden opened in 2020."}]}'),
                generated("The synthetic garden opened in 2020. https://example.test/garden-history"),
                generated('{"findings":[]}'),
            ],
        }
    );
    const openAiClient = {
        ...createOpenAI({ apiKey: "synthetic-test-key" }),
        responses: () => openAiResearchModel,
    } as unknown as ReturnType<typeof createOpenAI>;
    const openAiProvider = createOpenAIFactCheckProvider(
        {
            client: openAiClient,
            model: "synthetic-model",
            providerOptions: () => ({ openai: { store: false } }),
        }
    );
    await openAiProvider.extractClaims("Synthetic Article claim.", instructions, signal, []);
    await openAiProvider.researchClaims([claim], instructions, signal);
    await openAiProvider.evaluateClaims([{ ...claim, evidence: "Synthetic evidence.", sources: [] }], instructions, signal);

    return openAiResearchModel.doGenerateCalls.map(projectCall);
}


async function captureNativeResearch(provider: AiProvider) {
    const model = new MockLanguageModelV3({ doGenerate: generated("Synthetic sourced research evidence.") });
    const research = createNativeFactCheckResearch(provider, "synthetic-test-key", model);
    if (!research)
        throw new Error(`No native research tool for ${provider}.`);

    await research([claim], instructions, new AbortController().signal);

    return model.doGenerateCalls.map(projectCall);
}
