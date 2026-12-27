import type { LanguageModel } from "ai";
import { budgetLanguageModel } from "../budgets/budgeted-language-model.js";
import { defaultModelExecutionPolicy, type AiProvider, type ModelExecutionPolicy, type ReasoningEffort, type TelemetryCaptureSource } from "@skladno/shared";

import { type OpenAiResponsesProviderOptions } from "./openai-responses.js";
import { getAiStageDiagnostics } from "../diagnostics/ai-stage-diagnostics.js";
import { acceptsModelCompletion } from "../../../application/model-execution/policies/model-execution-policy.js";
import { createResponseProviderOptions, readResponseContinuation } from "./ai-sdk-response-policy.js";


export { createProviderError } from "../recovery/model-provider-error.js";


export function isAcceptedFinish(reason: string): boolean {
    return acceptsModelCompletion(reason);
}


export type SupportingTextProviderOptions = OpenAiResponsesProviderOptions | undefined;


export function createAiSdkTimeout(policy: ModelExecutionPolicy) {
    const timeout = {
        ...(policy.firstTokenTimeoutMs === null ? {} : { firstChunkMs: policy.firstTokenTimeoutMs }),
        ...(policy.streamInactivityTimeoutMs === null ? {} : { chunkMs: policy.streamInactivityTimeoutMs }),
    };
    return Object.keys(timeout).length > 0 ? timeout : undefined;
}


export function createAiSdkTotalTimeout(policy: ModelExecutionPolicy) {
    return policy.firstTokenTimeoutMs === null ? undefined : { totalMs: policy.firstTokenTimeoutMs };
}


export function createAiSdkGenerationOptions(
    {
        model, signal, providerOptions, stage = "editorial_generation", telemetry, hadPreviousResponseId,
        executionPolicy = defaultModelExecutionPolicy, streaming = true,
    }: {
        model: LanguageModel; signal: AbortSignal; providerOptions?: SupportingTextProviderOptions;
        stage?: Parameters<typeof getAiStageDiagnostics>[0]; telemetry?: TelemetryCaptureSource; hadPreviousResponseId?: boolean;
        executionPolicy?: ModelExecutionPolicy;
        streaming?: boolean;
    }
) {
    return {
        model: budgetLanguageModel(model),
        maxRetries: 0,
        timeout: streaming ? createAiSdkTimeout(executionPolicy) : createAiSdkTotalTimeout(executionPolicy),
        abortSignal: signal,
        telemetry: { isEnabled: false },
        providerOptions,
        ...getAiStageDiagnostics(stage, telemetry, signal, { hadPreviousResponseId }),
    };
}


export function getSupportingTextProviderOptions(provider: AiProvider, reasoningEffort?: ReasoningEffort): SupportingTextProviderOptions {
    return createResponseProviderOptions({ provider, storeResponses: false, reasoningEffort });
}


export function getEditorialProviderOptions(
    { provider,
        storeResponses,
        previousResponseId,
        reasoningEffort }: { provider: AiProvider;
        storeResponses: boolean;
        previousResponseId
        ?: string;
        reasoningEffort
        ?: ReasoningEffort }
): SupportingTextProviderOptions {
    return createResponseProviderOptions({ provider, storeResponses, previousResponseId, reasoningEffort });
}


export function getContinuationToken(
    { provider,
        storeResponses,
        metadata }: { provider: AiProvider;
        storeResponses: boolean;
        metadata: unknown }
): string | undefined {
    return readResponseContinuation({ provider, storeResponses }, metadata);
}
