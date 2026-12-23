import type { TelemetryAiFailure, TelemetryAiStage } from "@skladno/shared";


export interface EvaluationStageDiagnostic {
    stage: TelemetryAiStage;
    outcome: "completed" | "failed" | "cancelled";
    elapsedMs: number;
    failure?: TelemetryAiFailure;
}
