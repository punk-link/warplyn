import { createLocalDiagnostics } from "../../diagnostics/local-diagnostics.js";
import { classifyModelFailure } from "../recovery/model-failure-classifier.js";
import { beginTelemetryCapture, type TelemetryAiFailure, type TelemetryAiStage, type TelemetryCaptureSource } from "@skladno/shared";
import { getAiOperationId } from "../../../application/telemetry/contracts/ai-operation-context.js";


const environmentFreeDiagnostics = createLocalDiagnostics({ environment: {} });
const finishReasons = new Set(["stop", "tool-calls", "length", "content-filter", "error", "other"]);


export function getAiStageDiagnostics(
    stage: TelemetryAiStage,
    telemetry?: TelemetryCaptureSource,
    signal?: AbortSignal,
    context?: { hadPreviousResponseId?: boolean },
) {
    let startedAt = performance.now();
    const capture = beginTelemetryCapture(telemetry);
    const operationId = getAiOperationId();
    let reported = false;
    const report = (outcome: "completed" | "failed" | "cancelled", failure?: TelemetryAiFailure, httpStatus?: number) => {
        if (reported)
            return;

        reported = true;
        try {
            capture(
                {
                    kind: "ai_stage_finished",
                    stage,
                    outcome,
                    elapsedMs: Math.round(performance.now() - startedAt),
                    ...(failure ? { failure } : {}),
                    ...(httpStatus ? { httpStatus } : {}),
                    ...(operationId ? { operationId } : {})
                }
            );
        } catch {
            return;
        }
    };

    return {
        onStepStart: () => {
            startedAt = performance.now();
            reported = false;
        },
        onStepEnd: ({ finishReason }: { finishReason: string }) => {
            environmentFreeDiagnostics.write(
                "ai.stage_finished",
                {
                    stage,
                    elapsedMs: Math.round(performance.now() - startedAt),
                    finishReason: finishReasons.has(finishReason)
                        ? finishReason : "unknown"
                }
            );

            report(finishReason === "stop" || finishReason === "tool-calls" ? "completed" : "failed");
        },
        onAbort: () => {
            const classification = classifyModelFailure(
                undefined,
                {
                    abortReason: signal?.aborted ? signal.reason : undefined,
                }
            );
            if (classification.category === "network")
                report("failed", classification.category, classification.status);
            else
                report("cancelled");
        },
        onError: ({ error }: { error: unknown }) => {
            const classification = classifyModelFailure(
                error,
                {
                    abortReason: signal?.aborted ? signal.reason : undefined,
                    hadPreviousResponseId: context?.hadPreviousResponseId,
                }
            );
            const { category, status } = classification;
            environmentFreeDiagnostics.write(
                "ai.stage_failed",
                {
                    stage,
                    elapsedMs: Math.round(performance.now() - startedAt),
                    category,
                    ...(status
                        ? { status } : {})
                }
            );


            if (category === "cancelled" || signal?.aborted && category === "unknown")
                report("cancelled");
            else
                report("failed", category, status);
        },
    };
}
