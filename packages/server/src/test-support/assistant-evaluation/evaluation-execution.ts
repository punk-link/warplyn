import type { LanguageModelV4CallOptions } from "@ai-sdk/provider";
import type { TelemetryCaptureSource, TelemetryEvent } from "@skladno/shared";
import type { EditorialEngine } from "../../application/editorial/engine/editorial-engine.js";
import type { AssistantAgent } from "../../application/assistant/agent/assistant-agent.js";
import type { AssistantActionIntentVerifier } from "../../application/assistant/agent/assistant-action-intent-verifier.js";
import type { EvaluationResult } from "./evaluation-result.js";
import type { EvaluationFaultInjection } from "./evaluation-fault-injection.js";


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
