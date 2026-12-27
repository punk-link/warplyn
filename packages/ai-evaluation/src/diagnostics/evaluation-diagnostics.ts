import type { TelemetryCaptureSource, TelemetryEvent } from "@skladno/shared";
import type { EvaluationStageDiagnostic } from "./contracts/evaluation-stage-diagnostic.js";


export type { EvaluationStageDiagnostic } from "./contracts/evaluation-stage-diagnostic.js";


interface EvaluationTelemetry {
    source: TelemetryCaptureSource;
    events: TelemetryEvent[];
}


export function createEvaluationTelemetry(): EvaluationTelemetry {
    const events: TelemetryEvent[] = [];
    return { events, source: { beginCapture: () => (event) => events.push(event) } };
}


export function allowlistedStageDiagnostics(events: readonly TelemetryEvent[], startIndex = 0): EvaluationStageDiagnostic[] {
    return events.slice(startIndex).flatMap(
        (event) => {
            if (event.kind !== "ai_stage_finished")
                return [];

            return [
                {
                    stage: event.stage,
                    outcome: event.outcome,
                    elapsedMs: event.elapsedMs,
                    ...(event.failure ? { failure: event.failure } : {})
                }
            ];
        }
    );
}
