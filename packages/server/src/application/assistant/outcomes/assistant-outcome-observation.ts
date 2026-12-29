export type AssistantOutcomeObservation =
    | "step_started"
    | "step_finished"
    | "discovery_miss"
    | "step_exhaustion"
    | "interrupted"
    | "validation_failed"
    | "completion_started";

export type AssistantOutcomeObserver = (event: AssistantOutcomeObservation) => void;


/** Never await recording, pass private context, or let an observer change execution. */
export function observeAssistantOutcome(observer: AssistantOutcomeObserver | undefined, event: AssistantOutcomeObservation): void {
    try {
        observer?.(event);
    } catch {
        return;
    }
}
