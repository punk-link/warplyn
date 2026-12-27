import assert from "node:assert/strict";
import test from "node:test";
import { APICallError, RetryError } from "ai";
import { MockLanguageModelV3 } from "ai/test";
import type { LanguageModelV3StreamPart } from "@ai-sdk/provider";
import { AI_PROVIDER, APPLICATION_ERROR, HTTP_STATUS, type TelemetryEvent } from "@skladno/shared";
import { AiSdkAssistantExecutor } from "../../../../src/infrastructure/assistant/ai-sdk-assistant-executor.js";
import { AiSdkAssistantActionIntentVerifier } from "../../../../src/infrastructure/assistant/ai-sdk-assistant-action-intent-verifier.js";
import { getAiStageDiagnostics } from "../../../../src/infrastructure/model-execution/diagnostics/ai-stage-diagnostics.js";
import { prepareModelRequest } from "../../../../src/infrastructure/model-execution/invocation/prepare-model-request.js";
import { ApplicationServiceError } from "../../../../src/application/errors/application-service-error.js";
import { MODEL_EXECUTION_ERROR } from "../../../../src/application/model-execution/errors/model-execution-errors.js";


// Product scenario: cross-cutting.private-diagnostics
const privateProviderDiagnosticPattern = /sentinel|provider\.invalid/;
const privateContinuationDiagnosticPattern = /private sentinel|provider\.invalid/;
const privateTimeoutDiagnosticPattern = /private deadline sentinel/;
test(
    "provider stream errors use safe diagnostics instead of SDK raw-error logging",
    async (context) => {
        const telemetry: TelemetryEvent[] = [];
        const lines: string[] = [];
        context.mock.method(
            process.stderr,
            "write",
            (line: string | Uint8Array) => {
                lines.push(String(line));
                return true;
            }
        );
        const rawLog = context.mock.method(console, "error", () => undefined);
        const error = Object.assign(new Error("private Article and secret credential"), { statusCode: 503 });
        const model = new MockLanguageModelV3(
            {
                doStream: {
                    stream: new ReadableStream<LanguageModelV3StreamPart>(
                        {
                            start(controller) {
                                controller.enqueue({ type: "error", error });
                                controller.close();
                            }
                        }
                    )
                }
            }
        );
        const executor = new AiSdkAssistantExecutor(
            {
                languageModel: model,
                provider: AI_PROVIDER.OPENAI,
                storeResponses: false,
                telemetry: { beginCapture: () => (event) => telemetry.push(event) }
            }
        );
        const events: string[] = [];
        await assert.rejects(
            async () => {
                for await (const event of executor.stream(
                    {
                        message: "Private prompt",
                        article: "",
                        scope: "article",
                        instructions: [],
                        history: [],
                        skills: [],
                        tools: []
                    },
                    new AbortController().signal
                ))
                    events.push(event.type);
            },
            { code: MODEL_EXECUTION_ERROR.NETWORK, message: MODEL_EXECUTION_ERROR.NETWORK }
        );
        assert.deepEqual(events, []);
        assert.equal(rawLog.mock.callCount(), 0);
        assert.equal(lines.length, 1);
        const diagnostic = JSON.parse(lines[0]!);
        assert.equal(diagnostic.stage, "assistant_step");
        assert.equal(diagnostic.status, 503);
        assert.equal(typeof diagnostic.elapsedMs, "number");
        const privateArticleSecretPattern = /private Article|secret credential|Private prompt|stack|statusCode/;
        assert.doesNotMatch(lines.join(""), privateArticleSecretPattern);
        assert.equal(telemetry.length, 1);
        assert.ok(telemetry[0]?.kind === "ai_stage_finished");
        assert.equal(telemetry[0].stage, "assistant_step");
        assert.equal(telemetry[0].outcome, "failed");
        assert.equal(telemetry[0].failure, "network");
        assert.equal(telemetry[0].httpStatus, 503);
        assert.doesNotMatch(JSON.stringify(telemetry), privateArticleSecretPattern);
    }
);


test(
    "verification failures identify the failed stage without leaking provider data",
    async (context) => {
        const telemetry: TelemetryEvent[] = [];
        const lines: string[] = [];
        context.mock.method(
            process.stderr,
            "write",
            (line: string | Uint8Array) => {
                lines.push(String(line));
                return true;
            }
        );
        const model = new MockLanguageModelV3(
            {
                doGenerate: async () => {
                    throw new Error("private verifier payload");
                }
            }
        );
        const verifier = new AiSdkAssistantActionIntentVerifier(model, undefined, { beginCapture: () => (event) => telemetry.push(event) });
        await assert.rejects(
            verifier.verifyReplacement(
                "Private prompt",
                "Private source",
                "Private replacement",
                "article",
                new AbortController().signal
            ),
            { code: MODEL_EXECUTION_ERROR.PROVIDER }
        );
        assert.equal(lines.length, 1);
        assert.equal(JSON.parse(lines[0]!).stage, "replacement_verification");
        const privateVerifierPayloadPattern = /private verifier payload|Private prompt|Private source|Private replacement/;
        assert.doesNotMatch(lines.join(""), privateVerifierPayloadPattern);
        assert.equal(telemetry.length, 1);
        assert.ok(telemetry[0]?.kind === "ai_stage_finished");
        assert.equal(telemetry[0].stage, "replacement_verification");
        assert.equal(telemetry[0].outcome, "failed");
        assert.doesNotMatch(JSON.stringify(telemetry), privateVerifierPayloadPattern);
    }
);


test(
    "stage telemetry measures each step once and isolates delivery failures",
    (context) => {
        let now = 0;
        context.mock.method(performance, "now", () => now);
        const events: TelemetryEvent[] = [];
        const callbacks = getAiStageDiagnostics("editorial_generation", { beginCapture: () => (event) => events.push(event) });
        callbacks.onStepStart();
        now = 150;
        callbacks.onStepEnd({ finishReason: "stop" });
        callbacks.onAbort();
        callbacks.onStepStart();
        now = 400;
        callbacks.onAbort();
        assert.deepEqual(
            events,
            [
                { kind: "ai_stage_finished", stage: "editorial_generation", outcome: "completed", elapsedMs: 150 },
                { kind: "ai_stage_finished", stage: "editorial_generation", outcome: "cancelled", elapsedMs: 250 },
            ]
        );
        const failing = getAiStageDiagnostics(
            "assistant_step",
            {
                beginCapture: () => () => {
                    throw new Error("offline");
                }
            }
        );
        assert.doesNotThrow(() => failing.onStepEnd({ finishReason: "stop" }));
    }
);


test(
    "diagnostics allowlist finish reasons and HTTP failure status",
    (context) => {
        const lines: string[] = [];
        context.mock.method(
            process.stdout,
            "write",
            (line: string | Uint8Array) => {
                lines.push(String(line));
                return true;
            }
        );
        context.mock.method(
            process.stderr,
            "write",
            (line: string | Uint8Array) => {
                lines.push(String(line));
                return true;
            }
        );
        const callbacks = getAiStageDiagnostics("editorial_generation");
        callbacks.onStepStart();
        callbacks.onStepEnd({ finishReason: "private finish metadata" });
        callbacks.onError({ error: { statusCode: "private status", message: "private payload" } });
        assert.equal(JSON.parse(lines[0]!).finishReason, "unknown");
        assert.equal(JSON.parse(lines[1]!).status, undefined);
        const privateFinishMetadataPattern = /private finish metadata|private status|private payload/;
        assert.doesNotMatch(lines.join(""), privateFinishMetadataPattern);
    }
);


test(
    "wrapped provider failures expose only a safe category and status",
    (context) => {
        const telemetry: TelemetryEvent[] = [];
        const lines: string[] = [];
        context.mock.method(
            process.stderr,
            "write",
            (line: string | Uint8Array) => {
                lines.push(String(line));
                return true;
            }
        );
        const wrapped = new RetryError(
            {
                message: "sentinel wrapper secret",
                reason: "maxRetriesExceeded",
                errors: [
                    new APICallError(
                        {
                            message: "sentinel provider message",
                            url: "https://provider.invalid/private-endpoint",
                            requestBodyValues: { article: "sentinel Article" },
                            responseBody: JSON.stringify({ error: { code: "sentinel-provider-code", message: "sentinel payload" } }),
                            data: { error: { code: "sentinel-provider-code", message: "sentinel payload" } },
                            statusCode: 503,
                        }
                    )
                ],
            }
        );
        const callbacks = getAiStageDiagnostics("editorial_generation", { beginCapture: () => (event) => telemetry.push(event) });

        callbacks.onError({ error: wrapped });

        assert.equal(lines.length, 1);
        const diagnostic = JSON.parse(lines[0]!);
        assert.equal(diagnostic.category, "network");
        assert.equal(diagnostic.status, 503);
        assert.equal(telemetry.length, 1);
        assert.ok(telemetry[0]?.kind === "ai_stage_finished");
        assert.equal(telemetry[0].failure, "network");
        assert.equal(telemetry[0].httpStatus, 503);
        assert.doesNotMatch(JSON.stringify({ lines, telemetry }), privateProviderDiagnosticPattern);
    }
);


test(
    "prepared continuation requests classify expired response diagnostics consistently",
    (context) => {
        const telemetry: TelemetryEvent[] = [];
        const lines: string[] = [];
        context.mock.method(
            process.stderr,
            "write",
            (line: string | Uint8Array) => {
                lines.push(String(line));
                return true;
            }
        );
        const request = prepareModelRequest(
            {
                messages: [],
                signal: new AbortController().signal,
                previousResponseId: "synthetic-response-id",
            },
            {
                languageModel: new MockLanguageModelV3({}),
                provider: AI_PROVIDER.OPENAI,
                storeResponses: true,
                telemetry: { beginCapture: () => (event) => telemetry.push(event) },
            }
        );
        const error = new APICallError(
            {
                message: "The previous response was not found",
                url: "https://provider.invalid/v1/responses",
                requestBodyValues: { previousResponseId: "synthetic-response-id" },
                statusCode: 404,
                responseBody: JSON.stringify({ error: { code: "previous_response_not_found", message: "private sentinel" } }),
            }
        );

        request.onError?.({ error });

        assert.equal(JSON.parse(lines[0]!).category, "session_expired");
        assert.equal(telemetry.length, 1);
        assert.ok(telemetry[0]?.kind === "ai_stage_finished");
        assert.equal(telemetry[0].outcome, "failed");
        assert.equal(telemetry[0].failure, "session_expired");
        assert.equal(telemetry[0].httpStatus, 404);
        assert.doesNotMatch(JSON.stringify({ lines, telemetry }), privateContinuationDiagnosticPattern);
    }
);


test(
    "timeout abort reasons remain network failures in error and abort callbacks",
    (context) => {
        const lines: string[] = [];
        context.mock.method(
            process.stderr,
            "write",
            (line: string | Uint8Array) => {
                lines.push(String(line));
                return true;
            }
        );
        const timeoutReasons = [
            new DOMException("private deadline sentinel", "TimeoutError"),
            new ApplicationServiceError(APPLICATION_ERROR.ASSISTANT_REQUEST_TIMED_OUT, HTTP_STATUS.BAD_REQUEST),
        ];
        const errorTelemetryByReason: TelemetryEvent[][] = [];
        const abortTelemetryByReason: TelemetryEvent[][] = [];

        for (const timeoutReason of timeoutReasons) {
            const controller = new AbortController();
            controller.abort(timeoutReason);
            const error = Object.assign(new Error("request aborted"), { name: "AbortError", cause: timeoutReason });
            const errorTelemetry: TelemetryEvent[] = [];
            const abortTelemetry: TelemetryEvent[] = [];
            errorTelemetryByReason.push(errorTelemetry);
            abortTelemetryByReason.push(abortTelemetry);

            getAiStageDiagnostics("editorial_generation", { beginCapture: () => (event) => errorTelemetry.push(event) }, controller.signal)
                .onError({ error });
            getAiStageDiagnostics("editorial_generation", { beginCapture: () => (event) => abortTelemetry.push(event) }, controller.signal)
                .onAbort();
        }

        assert.equal(lines.length, 2);
        for (const line of lines) {
            const diagnostic = JSON.parse(line);
            assert.equal(diagnostic.category, "network");
            assert.equal(diagnostic.status, undefined);
        }

        for (const events of [...errorTelemetryByReason, ...abortTelemetryByReason]) {
            assert.ok(events[0]?.kind === "ai_stage_finished");
            assert.equal(events[0].outcome, "failed");
            assert.equal(events[0].failure, "network");
            assert.equal(events[0].httpStatus, undefined);
        }

        assert.doesNotMatch(JSON.stringify({ lines, errorTelemetryByReason, abortTelemetryByReason }), privateTimeoutDiagnosticPattern);
    }
);
