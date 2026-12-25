import assert from "node:assert/strict";
import test from "node:test";
import { APICallError } from "ai";
import { z } from "zod";
import { MockLanguageModelV3 } from "ai/test";
import { defaultModelExecutionPolicy } from "@skladno/shared";
import { generated } from "../../../../test-support/effective-model-call-fixture-utils.js";
import { AiSdkTextModelExecutor } from "../../../../src/infrastructure/model-execution/invocation/ai-sdk-text-model-executor.js";
import { AiSdkStructuredModelExecutor } from "../../../../src/infrastructure/model-execution/invocation/ai-sdk-structured-model-executor.js";


test(
    "text and structured execution preserve options, signal, finish and usage",
    async () => {
        const controller = new AbortController();
        const options = { openai: { store: false, reasoningEffort: "low" as const } };
        const model = new MockLanguageModelV3(
            {
                doGenerate: async (request) => {
                    assert.ok(request.abortSignal);
                    assert.equal(request.abortSignal.aborted, false);
                    assert.deepEqual(request.providerOptions, options);
                    assert.equal(request.maxOutputTokens, 8192);

                    return generated('{"value":"synthetic"}');
                }
            }
        );
        const text = await new AiSdkTextModelExecutor(model, options).generate({ prompt: "Synthetic request", signal: controller.signal });
        assert.equal(text.finishReason, "stop");
        assert.equal(text.text, '{"value":"synthetic"}');
        assert.deepEqual(text.usage, { inputTokens: 1, outputTokens: 1, totalTokens: 2 });
        const structured = await new AiSdkStructuredModelExecutor(model, options).generate(
            {
                prompt: "Synthetic request",
                signal: controller.signal,
                schema: z.object({ value: z.string() }),
            }
        );
        assert.equal(structured.finishReason, "stop");
        assert.deepEqual(structured.output, { value: "synthetic" });
        assert.deepEqual(structured.usage, text.usage);
    }
);


test(
    "structured SDK retries are disabled and one recovery owner counts both attempts",
    async () => {
        const failure = new APICallError(
            {
                message: "Synthetic provider failure",
                url: "https://provider.invalid/v1/responses",
                requestBodyValues: {},
                statusCode: 503,
                isRetryable: true
            }
        );
        let attempts = 0;
        const model = new MockLanguageModelV3(
            {
                doGenerate: async () => {
                    attempts += 1;
                    throw failure;
                }
            }
        );

        await assert.rejects(
            new AiSdkStructuredModelExecutor(model).generate(
                {
                    prompt: "Synthetic request",
                    signal: new AbortController().signal,
                    schema: z.object({ value: z.string() })
                }
            )
        );

        assert.equal(attempts, 2);
    }
);


test(
    "configured structured retries allow two additional provider attempts",
    async () => {
        const failure = new APICallError(
            {
                message: "Synthetic provider failure",
                url: "https://provider.invalid/v1/responses",
                requestBodyValues: {},
                statusCode: 503,
                isRetryable: true
            }
        );
        let attempts = 0;
        const model = new MockLanguageModelV3(
            {
                doGenerate: async () => {
                    attempts += 1;
                    if (attempts <= 2)
                        throw failure;

                    return generated('{"value":"recovered"}');
                }
            }
        );
        const result = await new AiSdkStructuredModelExecutor(
            model,
            undefined,
            undefined,
            { ...defaultModelExecutionPolicy, maxRetries: 2 }
        ).generate(
            {
                prompt: "Synthetic request",
                signal: new AbortController().signal,
                schema: z.object({ value: z.string() }),
            }
        );

        assert.equal(attempts, 3);
        assert.deepEqual(result.output, { value: "recovered" });
    }
);


test(
    "non-streaming structured generation enforces its configured call deadline",
    async (context) => {
        context.mock.timers.enable({ apis: ["setTimeout"] });
        let attempts = 0;
        const model = new MockLanguageModelV3(
            {
                doGenerate: async ({ abortSignal }) => {
                    attempts += 1;
                    return new Promise(
                        (_resolve, reject) => {
                            abortSignal?.addEventListener("abort", () => reject(abortSignal.reason), { once: true });
                        }
                    );
                }
            }
        );
        const promise = new AiSdkStructuredModelExecutor(
            model,
            undefined,
            undefined,
            { ...defaultModelExecutionPolicy, firstTokenTimeoutMs: 5, maxRetries: 0 }
        ).generate(
            {
                prompt: "Synthetic request",
                signal: new AbortController().signal,
                schema: z.object({ value: z.string() }),
            }
        );
        await new Promise<void>((resolve) => setImmediate(resolve));
        context.mock.timers.tick(5);

        await assert.rejects(promise);
        assert.equal(attempts, 1);
    }
);


// Product scenario: editorial-workflows.assistant-request-recovery
test(
    "supporting execution honors a zero-retry connection policy",
    async () => {
        const failure = new APICallError(
            {
                message: "Synthetic provider failure",
                url: "https://provider.invalid/v1/responses",
                requestBodyValues: {},
                statusCode: 503,
                isRetryable: true
            }
        );
        let attempts = 0;
        const model = new MockLanguageModelV3(
            {
                doGenerate: async () => {
                    attempts += 1;
                    throw failure;
                }
            }
        );

        await assert.rejects(
            new AiSdkStructuredModelExecutor(
                model,
                undefined,
                undefined,
                { ...defaultModelExecutionPolicy, maxRetries: 0 }
            ).generate(
                {
                    prompt: "Synthetic request",
                    signal: new AbortController().signal,
                    schema: z.object({ value: z.string() })
                }
            )
        );

        assert.equal(attempts, 1);
    }
);
