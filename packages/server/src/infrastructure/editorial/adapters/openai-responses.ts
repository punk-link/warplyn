import { AI_PROVIDER, type ReasoningEffort } from "@skladno/shared";
import { createResponseProviderOptions, readResponseContinuation } from "./model-execution/ai-sdk-response-policy.js";


export function getOpenAiResponseId(metadata: unknown): string | undefined {
    return readResponseContinuation({ provider: AI_PROVIDER.OPENAI, storeResponses: true }, metadata);
}


export function getOpenAiResponsesProviderOptions(storeResponses: boolean, previousResponseId?: string, reasoningEffort?: ReasoningEffort) {
    return createResponseProviderOptions({ provider: AI_PROVIDER.OPENAI, storeResponses, previousResponseId, reasoningEffort })!;
}


export type OpenAiResponsesProviderOptions = ReturnType<typeof getOpenAiResponsesProviderOptions>;
