import type { AiProvider, ReasoningEffort } from "@skladno/shared";


/** Provider-neutral persistence policy; supporting work never stores responses. */
export interface ModelExecutionPolicy {
    provider: AiProvider;
    storeResponses: boolean;
    previousResponseId?: string;
    reasoningEffort?: ReasoningEffort;
}


export function acceptsModelCompletion(reason: string): boolean {
    return reason === "stop" || reason === "tool-calls";
}
