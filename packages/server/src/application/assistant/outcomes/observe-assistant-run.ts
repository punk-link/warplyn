import { ASSISTANT_EVENT, type AssistantEvent, type AssistantCompletedArtifact } from "@skladno/shared";
import type { PreparedAssistantRequest } from "../requests/preparation/prepared-assistant-request.js";
import { ModelExecutionError } from "../../model-execution/errors/model-execution-error.js";
import { AssistantOutcomeAggregates } from "./assistant-outcome-aggregates.js";
import { AssistantOutcomeRun } from "./assistant-outcome-run.js";


/** Recording has no I/O, promises, unbounded labels, or failure path into editorial execution. */
export function recordAssistantOutcome(action: () => void): void {
    try {
        action();
    } catch {
        return;
    }
}


export async function* observeAssistantRun(
    aggregates: AssistantOutcomeAggregates,
    request: PreparedAssistantRequest,
    signal: AbortSignal,
    source: AsyncIterable<AssistantEvent>,
): AsyncIterable<AssistantEvent> {
    let run: AssistantOutcomeRun | undefined;
    recordAssistantOutcome(
        () => {
            run = new AssistantOutcomeRun(aggregates);
            request.execution.observeOutcome = (event) => run?.observe(event);
        }
    );
    try {
        for await (const event of source) {
            if (event.type === ASSISTANT_EVENT.COMPLETED)
                recordAssistantOutcome(() => run?.complete(completedArtifact(event), signal.aborted));

            yield event;
        }
    } catch (error) {
        const invalid = error instanceof ModelExecutionError && (error.code === "invalid_output" || error.code === "incomplete_stream");
        recordAssistantOutcome(() => run?.finish(run.failure(signal.aborted, invalid)));
        throw error;
    } finally {
        recordAssistantOutcome(() => run?.finish(signal.aborted ? "cancelled" : "failed"));
        recordAssistantOutcome(
            () => {
                delete request.execution.observeOutcome;
            }
        );
    }
}


function completedArtifact(event: Extract<AssistantEvent, { type: "completed" }>): AssistantCompletedArtifact {
    if (event.result?.alternatives)
        return "alternatives";

    switch (event.responseKind) {
        case "proposal_prepared":
            return "proposal";
        case "proposal_and_findings_prepared":
            return "proposal";
        case "translation_proposal_prepared":
            return "translation";
        case "findings_prepared":
            return "findings";
        case "findings_partial":
            return "partial_findings";
        case "edit_applied":
            return "edit";
        default:
            return "none";
    }
}
