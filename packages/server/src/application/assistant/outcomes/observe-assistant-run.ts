import { ASSISTANT_EVENT, type AssistantEvent, type TimedTelemetryCapture, type AssistantCompletedArtifact } from "@skladno/shared";
import type { PreparedAssistantRequest } from "../requests/preparation/prepared-assistant-request.js";
import { captureAssistantOutcome, getAiFailureCategory } from "../../telemetry/contracts/ai-failure-category.js";
import { ModelExecutionError } from "../../model-execution/errors/model-execution-error.js";
import { AssistantOutcomeAggregates } from "./assistant-outcome-aggregates.js";
import { AssistantOutcomeRun } from "./assistant-outcome-run.js";


/** Recording has no I/O, promises, unbounded labels, or failure path into editorial execution. */
export function recordAssistantOutcome<T>(action: () => T): T | undefined {
    try {
        return action();
    } catch {
        return;
    }
}


export async function* observeAssistantRun(
    aggregates: AssistantOutcomeAggregates,
    request: PreparedAssistantRequest,
    signal: AbortSignal,
    observed: TimedTelemetryCapture,
    source: AsyncIterable<AssistantEvent>,
): AsyncIterable<AssistantEvent> {
    let run: AssistantOutcomeRun | undefined;
    recordAssistantOutcome(
        () => {
            run = new AssistantOutcomeRun(aggregates);
            request.execution.observeOutcome = (event) => run?.observe(event);
        }
    );
    let terminal = false;
    try {
        for await (const event of source) {
            if (event.type === ASSISTANT_EVENT.COMPLETED && !terminal) {
                terminal = true;
                const metrics = recordAssistantOutcome(() => run?.complete(completedArtifact(event), signal.aborted));
                captureAssistantOutcome(observed, "completed", metrics);
            }

            yield event;
        }
    } catch (error) {
        if (!terminal) {
            terminal = true;
            captureInterruptedRun(run, observed, signal.aborted, error);
        }

        throw error;
    } finally {
        if (!terminal)
            captureInterruptedRun(run, observed, signal.aborted);

        recordAssistantOutcome(
            () => {
                delete request.execution.observeOutcome;
            }
        );
    }
}


function captureInterruptedRun(run: AssistantOutcomeRun | undefined, observed: TimedTelemetryCapture, cancelled: boolean, error?: unknown): void {
    const invalid = error instanceof ModelExecutionError && (error.code === "invalid_output" || error.code === "incomplete_stream");
    const metrics = recordAssistantOutcome(() => run?.finish(run.failure(cancelled, invalid)));
    captureAssistantOutcome(observed, cancelled ? "cancelled" : "failed", metrics, cancelled ? "cancelled" : getAiFailureCategory(error));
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
