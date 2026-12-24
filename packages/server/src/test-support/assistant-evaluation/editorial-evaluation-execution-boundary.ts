import type { LanguageModel } from "ai";
import type { TelemetryCaptureSource } from "@skladno/shared";
import type { EditorialEngineEvent } from "../../application/editorial/engine/editorial-engine-event.js";
import type { EditorialEngineRequest } from "../../application/editorial/engine/editorial-engine-request.js";
import type { captureEvaluationModelCalls } from "./evaluation-model-call-capture.js";
import type { CapturedEvaluationModel } from "./captured-evaluation-model.js";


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
