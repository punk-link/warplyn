import type { LanguageModelV4CallOptions } from "@ai-sdk/provider";
import type { TelemetryCaptureSource, TelemetryEvent } from "@skladno/shared";
import { type EditorialEngine } from "@skladno/server/testing/model-contracts";
import { type AssistantAgent } from "@skladno/server/testing/model-contracts";
import { type AssistantActionIntentVerifier } from "@skladno/server/testing/model-contracts";
import type { EvaluationResult } from "../assistant/observation/evaluation-result.js";
import type { EvaluationFaultInjection } from "../assistant/faults/evaluation-fault-injection.js";


export interface EvaluationExecution {
    engine: EditorialEngine;
    agent: AssistantAgent;
    verifier: AssistantActionIntentVerifier;
    liveWorkflow: boolean;
    signal: AbortSignal;
    mode?: EvaluationResult["mode"];
    modelStepCount?: () => number;
    modelCalls?: () => readonly LanguageModelV4CallOptions[];
    transformModelCall?: (call: LanguageModelV4CallOptions) => LanguageModelV4CallOptions;
    telemetry?: TelemetryCaptureSource;
    telemetryEvents?: TelemetryEvent[];
    faultInjection?: EvaluationFaultInjection;
}
