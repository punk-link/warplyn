import type { TelemetryEvent } from "@skladno/shared";
import assert from "node:assert/strict";
import test from "node:test";
import { allowlistedStageDiagnostics, createEvaluationTelemetry } from "../../src/diagnostics/evaluation-diagnostics.js";

const privateSentinelPattern = /private-(?:operation|provider-error|prompt)-sentinel/u;

test(
    "evaluation diagnostics retain only allowlisted stage outcome metadata",
    () => {
        const telemetry = createEvaluationTelemetry();
        const event = {
            kind: "ai_stage_finished",
            stage: "editorial_generation",
            outcome: "failed",
            elapsedMs: 42,
            failure: "provider",
            operationId: "private-operation-sentinel",
            providerMessage: "private-provider-error-sentinel",
            prompt: "private-prompt-sentinel",
        } as unknown as TelemetryEvent;
        telemetry.source.beginCapture()(event);

        const diagnostics = allowlistedStageDiagnostics(telemetry.events);

        assert.deepEqual(diagnostics, [{ stage: "editorial_generation", outcome: "failed", elapsedMs: 42, failure: "provider" }]);
        assert.doesNotMatch(JSON.stringify(diagnostics), privateSentinelPattern);
    }
);
