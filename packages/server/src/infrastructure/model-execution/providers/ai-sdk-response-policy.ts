import { AI_PROVIDER } from "@skladno/shared";
import type { ModelExecutionPolicy } from "../../../application/model-execution/policies/model-execution-policy.js";


export function createResponseProviderOptions(policy: ModelExecutionPolicy) {
    if (policy.provider !== AI_PROVIDER.OPENAI)
        return undefined;

    return {
        openai: {
            store: policy.storeResponses,
            ...(policy.storeResponses && policy.previousResponseId ? { previousResponseId: policy.previousResponseId } : {}),
            ...(policy.reasoningEffort ? { reasoningEffort: policy.reasoningEffort } : {}),
        },
    };
}


export function readResponseContinuation(policy: ModelExecutionPolicy, metadata: unknown): string | undefined {
    if (policy.provider !== AI_PROVIDER.OPENAI || !policy.storeResponses)
        return undefined;

    if (!metadata || typeof metadata !== "object" || !("openai" in metadata))
        return undefined;

    const provider = metadata.openai;
    if (!provider || typeof provider !== "object" || !("responseId" in provider))
        return undefined;

    return typeof provider.responseId === "string" ? provider.responseId : undefined;
}
