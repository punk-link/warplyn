import type { AssistantRunMetrics } from "@skladno/shared";
import type { beginAiOperation } from "../../../telemetry/contracts/ai-operation-context.js";
import { captureAssistantOutcome, getAiFailureCategory } from "../../../telemetry/contracts/ai-failure-category.js";


export function capturePreparationFailure(observed: ReturnType<typeof beginAiOperation>, error: unknown, metrics?: AssistantRunMetrics): void {
    observed.capture(
        {
            kind: "ai_stage_finished",
            stage: "request_preparation",
            outcome: "failed",
            elapsedMs: observed.elapsedMs(),
            failure: getAiFailureCategory(error),
            operationId: observed.operationId
        }
    );
    captureAssistantOutcome(observed, "failed", metrics, getAiFailureCategory(error));
}
