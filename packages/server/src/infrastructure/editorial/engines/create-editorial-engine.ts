import { AI_PROVIDER, type AiProvider, type ModelExecutionPolicy, type TelemetryCaptureSource } from "@skladno/shared";
import { createOpenAI } from "@ai-sdk/openai";
import type { LanguageModel } from "ai";

import type { EditorialEngine } from "../../../application/editorial/engine/ports/editorial-engine.js";
import { AiSdkEditorialEngine } from "./ai-sdk-editorial-engine.js";
import type { FactCheckProvider } from "../adapters/fact-checking/fact-check-provider.js";
import { createOpenAIFactCheckProvider } from "../adapters/fact-checking/openai-fact-check-provider.js";
import { createNativeFactCheckResearch } from "../adapters/fact-checking/native-fact-check-research.js";
import { createProviderModel } from "../adapters/providers/provider-model.js";
import { getOpenAiResponsesProviderOptions } from "../../model-execution/providers/openai-responses.js";
import { createSourcedFactCheckProvider } from "../adapters/fact-checking/sourced-fact-check-provider.js";
import { createFactClaimMatcher } from "../adapters/fact-checking/fact-claim-matcher.js";
import { timeFactCheckProvider } from "../adapters/fact-checking/timed-fact-check-provider.js";


function createFactCheckProvider(options: Parameters<typeof createEditorialEngine>[0]): FactCheckProvider | undefined {
    if (!options.sourcedResearch)
        return undefined;

    let provider: FactCheckProvider;
    if (options.provider === AI_PROVIDER.OPENAI) {
        provider = createOpenAIFactCheckProvider(
            {
                client: createOpenAI({ apiKey: options.apiKey }),
                model: options.model,
                executionPolicy: options.executionPolicy,
                providerOptions: (previousResponseId) => getOpenAiResponsesProviderOptions(options.storeResponses, previousResponseId, options.reasoningEffort),
            }
        );
    } else {
        const model = createProviderModel(options);
        const research = createNativeFactCheckResearch(options.provider, options.apiKey, model, options.executionPolicy);
        if (!research)
            return undefined;

        provider = createSourcedFactCheckProvider(model, research, options.executionPolicy);
    }

    return timeFactCheckProvider(
        {
            ...provider,
            matchClaims: createFactClaimMatcher(
                options.matchModel ?? createProviderModel(options),
                options.matchExecutionPolicy ?? options.executionPolicy
            )
        }
    );
}


export function createEditorialEngine(
    options: {
        apiKey: string; provider: AiProvider; model: string; storeResponses: boolean; sourcedResearch: boolean; connectionId?: string;
        reasoningEffort?: "low" | "medium" | "high"; matchModel?: LanguageModel; telemetry?: TelemetryCaptureSource;
        executionPolicy?: ModelExecutionPolicy;
        matchExecutionPolicy?: ModelExecutionPolicy;
    }
): EditorialEngine {
    const factCheckProvider = createFactCheckProvider(options);

    return new AiSdkEditorialEngine(
        {
            provider: options.provider,
            telemetry: options.telemetry,
            languageModel: createProviderModel(options),
            factCheckProvider,
            storeResponses: options.storeResponses,
            executionPolicy: options.executionPolicy,
            reasoningEffort: options.reasoningEffort,
            ...(options.connectionId ? { continuationScope: { connectionId: options.connectionId, provider: options.provider, model: options.model } } : {}),
        }
    );
}
