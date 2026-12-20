import type { LanguageModel } from "ai";
import { type AiProvider, type ReasoningEffort, type TelemetryCaptureSource } from "@skladno/shared";

import { type OpenAiResponsesProviderOptions } from "./openai-responses.js";
import { getAiStageDiagnostics } from "./ai-stage-diagnostics.js";
import { acceptsModelCompletion } from "../../application/model-execution/model-execution-policy.js";
import { createResponseProviderOptions, readResponseContinuation } from "./ai-sdk-response-policy.js";


export { createProviderError } from "./model-provider-error.js";


export function isAcceptedFinish(reason: string): boolean {
    return acceptsModelCompletion(reason);
}


export type SupportingTextProviderOptions = OpenAiResponsesProviderOptions | undefined;


export function createAiSdkGenerationOptions({
    model, signal, providerOptions, stage = "editorial_generation", telemetry, hadPreviousResponseId,
}: {
    model: LanguageModel; signal: AbortSignal; providerOptions?: SupportingTextProviderOptions;
    stage?: Parameters<typeof getAiStageDiagnostics>[0]; telemetry?: TelemetryCaptureSource; hadPreviousResponseId?: boolean;
}) {
    return {
        model,
        abortSignal: signal,
        telemetry: { isEnabled: false },
        providerOptions,
        ...getAiStageDiagnostics(stage, telemetry, signal, { hadPreviousResponseId }),
    };
}


export function getSupportingTextProviderOptions(provider: AiProvider, reasoningEffort?: ReasoningEffort): SupportingTextProviderOptions {
    return createResponseProviderOptions({ provider, storeResponses: false, reasoningEffort });
}


export function getEditorialProviderOptions({ provider,
    storeResponses,
    previousResponseId,
    reasoningEffort }: { provider: AiProvider;
    storeResponses: boolean;
    previousResponseId
    ?: string;
    reasoningEffort
    ?: ReasoningEffort }): SupportingTextProviderOptions {
    return createResponseProviderOptions({ provider, storeResponses, previousResponseId, reasoningEffort });
}


export function getContinuationToken({ provider,
    storeResponses,
    metadata }: { provider: AiProvider;
    storeResponses: boolean;
    metadata: unknown }): string | undefined {
    return readResponseContinuation({ provider, storeResponses }, metadata);
}
