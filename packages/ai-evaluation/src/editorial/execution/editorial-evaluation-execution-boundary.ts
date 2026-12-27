import type { LanguageModel } from "ai";
import type { TelemetryCaptureSource } from "@skladno/shared";
import { type EditorialEngineEvent } from "@skladno/server/testing/model-contracts";
import { type EditorialEngineRequest } from "@skladno/server/testing/model-contracts";
import type { captureEvaluationModelCalls } from "../../diagnostics/evaluation-model-call-capture.js";
import type { CapturedEvaluationModel } from "../../diagnostics/contracts/captured-evaluation-model.js";


export type EditorialEvaluationExecutionBoundary = (
    input: {
        request: EditorialEngineRequest;
        responseText: string;
        signal: AbortSignal;
        captureModel: (
            role: "assistant" | "editorial",
            model: Exclude<LanguageModel, string>,
            transform?: Parameters<typeof captureEvaluationModelCalls>[1]
        ) => CapturedEvaluationModel["model"];
        telemetry: TelemetryCaptureSource;
    }
) => AsyncIterable<EditorialEngineEvent> | Promise<AsyncIterable<EditorialEngineEvent>>;
