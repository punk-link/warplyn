import assert from "node:assert/strict";
import test from "node:test";
import { APICallError } from "ai";
import { defaultModelExecutionPolicy } from "@skladno/shared";
import { MockLanguageModelV3 } from "ai/test";
import type { LanguageModelV3StreamPart } from "@ai-sdk/provider";
import { AiSdkModelStreamExecutor } from "../../../model-execution/ai-sdk-model-stream-executor.js";
import type { ModelCallRecoveryRuntime } from "../../../model-execution/model-call-recovery-runtime.js";


// Product scenarios: editorial-workflows.assistant-request-recovery
function createModel(finish?: "stop" | "length") {
    return new MockLanguageModelV3(
        {
            doStream: {
                stream: new ReadableStream<LanguageModelV3StreamPart>(
                    {
                        start(controller) {
                            controller.enqueue({ type: "text-start", id: "text" });
                            controller.enqueue({ type: "text-delta", id: "text", delta: "Synthetic writing" });
                            controller.enqueue({ type: "text-end", id: "text" });
                            if (finish)
                                controller.enqueue(
                                    {
                                        type: "finish",
                                        finishReason: { unified: finish, raw: undefined },
                                        usage: {
                                            inputTokens: { total: 3, noCache: 3, cacheRead: 0, cacheWrite: 0 },
                                            outputTokens: { total: 2, text: 2, reasoning: 0 }
                                        },
                                        providerMetadata: { openai: { responseId: "synthetic-response" } }
                                    }
                                );

                            controller.close();
                        }
                    }
                ),
            }
        }
    );
}


function createRuntime() {
    const sleeps: number[] = [];
    const runtime: ModelCallRecoveryRuntime = {
        now: () => 0,
        random: () => 0.5,
        sleep: async (milliseconds, signal) => {
            sleeps.push(milliseconds);
            signal.throwIfAborted();
        },
    };
    return { runtime, sleeps };
}


function requestOptions(model: MockLanguageModelV3) {
    return { model, prompt: "Synthetic request", abortSignal: new AbortController().signal, onError: () => undefined };
}


async function collectEvents(executor: AiSdkModelStreamExecutor, signal = new AbortController().signal) {
    const events = [];
    for await (const event of executor.stream(signal))
        events.push(event.type === "text" ? event.text : event.type);

    return events;
}


async function flushMicrotasks() {
    await new Promise<void>((resolve) => setImmediate(resolve));
    for (let index = 0; index < 30; index += 1)
        await Promise.resolve();
}


for (const reason of ["stop", "length"] as const) {
    test(
        `stream preserves ${reason} finish, continuation and usage`,
        async () => {
            const executor = new AiSdkModelStreamExecutor(
                requestOptions(createModel(reason)),
                (metadata) => (metadata as { openai: { responseId: string } }).openai.responseId,
                { replaySafe: true }
            );
            const events = [];
            for await (const event of executor.stream(new AbortController().signal))
                events.push(event);

            assert.deepEqual(
                events,
                [{ type: "text", text: "Synthetic writing" }, {
                    type: "finished",
                    finishReason: reason,
                    continuation: "synthetic-response",
                    usage: { inputTokens: 3, outputTokens: 2, totalTokens: 5 },
                }]
            );
        }
    );
}


test(
    "a stream without finish cannot report completion",
    async () => {
        const executor = new AiSdkModelStreamExecutor(requestOptions(createModel()), () => undefined, { replaySafe: false });
        const events = [];
        try {
            for await (const event of executor.stream(new AbortController().signal))
                events.push(event);
        } catch (error) {
            assert.ok(error instanceof Error);
        }

        assert.equal(events.some((event) => event.type === "finished" && event.finishReason === "stop"), false);
    }
);


test(
    "an already cancelled stream cannot complete",
    async () => {
        const controller = new AbortController();
        controller.abort();
        const executor = new AiSdkModelStreamExecutor(requestOptions(createModel("stop")), () => undefined, { replaySafe: false });
        const events = [];
        for await (const event of executor.stream(controller.signal))
            events.push(event);

        assert.equal(events.some((event) => event.type === "finished"), false);
        assert.ok(events.some((event) => event.type === "aborted"));
    }
);


test(
    "provider stream errors cannot report completion",
    async () => {
        const failure = new Error("Synthetic provider failure");
        const model = new MockLanguageModelV3(
            {
                doStream: {
                    stream: new ReadableStream<LanguageModelV3StreamPart>(
                        {
                            start(controller) {
                                controller.enqueue({ type: "error", error: failure });
                                controller.close();
                            },
                        }
                    )
                }
            }
        );
        const executor = new AiSdkModelStreamExecutor(requestOptions(model), () => undefined, { replaySafe: false });
        const events = [];
        for await (const event of executor.stream(new AbortController().signal))
            events.push(event);

        assert.deepEqual(events, [{ type: "failed", error: failure }]);
    }
);


test(
    "a throttled replay-safe stream retries once before producing output",
    async () => {
        const failure = new APICallError(
            {
                message: "Synthetic throttling",
                url: "https://provider.invalid/v1/responses",
                requestBodyValues: {},
                statusCode: 429,
                responseHeaders: { "retry-after": "1" },
                isRetryable: true
            }
        );
        let attempts = 0;
        const model = new MockLanguageModelV3(
            {
                doStream: async () => {
                    attempts += 1;
                    if (attempts === 1)
                        throw failure;

                    return {
                        stream: new ReadableStream<LanguageModelV3StreamPart>(
                            {
                                start(controller) {
                                    controller.enqueue({ type: "text-start", id: "text" });
                                    controller.enqueue({ type: "text-delta", id: "text", delta: "Recovered writing" });
                                    controller.enqueue({ type: "text-end", id: "text" });
                                    controller.enqueue(
                                        {
                                            type: "finish",
                                            finishReason: { unified: "stop", raw: undefined },
                                            usage: {
                                                inputTokens: { total: 1, noCache: 1, cacheRead: 0, cacheWrite: 0 },
                                                outputTokens: { total: 1, text: 1, reasoning: 0 },
                                            }
                                        }
                                    );
                                    controller.close();
                                }
                            }
                        )
                    };
                }
            }
        );
        const { runtime, sleeps } = createRuntime();
        const executor = new AiSdkModelStreamExecutor(requestOptions(model), () => undefined, { replaySafe: true, runtime });
        const events = [];
        for await (const event of executor.stream(new AbortController().signal))
            events.push(event.type === "text" ? event.text : event.type);

        assert.equal(attempts, 2);
        assert.deepEqual(sleeps, [1000]);
        assert.deepEqual(events, ["Recovered writing", "finished"]);
    }
);


test(
    "configured stream retries allow two additional provider attempts",
    async () => {
        const failure = new APICallError(
            {
                message: "Synthetic temporary failure",
                url: "https://provider.invalid/v1/responses",
                requestBodyValues: {},
                statusCode: 503,
                isRetryable: true
            }
        );
        let attempts = 0;
        const model = new MockLanguageModelV3(
            {
                doStream: async () => {
                    attempts += 1;
                    if (attempts <= 2)
                        throw failure;

                    return {
                        stream: new ReadableStream<LanguageModelV3StreamPart>(
                            {
                                start(controller) {
                                    controller.enqueue({ type: "text-start", id: "text" });
                                    controller.enqueue({ type: "text-delta", id: "text", delta: "Recovered writing" });
                                    controller.enqueue({ type: "text-end", id: "text" });
                                    controller.enqueue(
                                        {
                                            type: "finish",
                                            finishReason: { unified: "stop", raw: undefined },
                                            usage: {
                                                inputTokens: { total: 3, noCache: 3, cacheRead: 0, cacheWrite: 0 },
                                                outputTokens: { total: 2, text: 2, reasoning: 0 }
                                            },
                                            providerMetadata: {}
                                        }
                                    );
                                    controller.close();
                                }
                            }
                        )
                    };
                }
            }
        );
        const { runtime, sleeps } = createRuntime();
        const executor = new AiSdkModelStreamExecutor(
            requestOptions(model),
            () => undefined,
            {
                replaySafe: true,
                policy: { ...defaultModelExecutionPolicy, maxRetries: 2, maxRetryAfterMs: 0 },
                runtime,
            }
        );
        const events = await collectEvents(executor);

        assert.equal(attempts, 3);
        assert.deepEqual(sleeps, [125, 250]);
        assert.deepEqual(events, ["Recovered writing", "finished"]);
    }
);


test(
    "zero stream retries makes exactly one provider attempt",
    async () => {
        const failure = new APICallError(
            {
                message: "Synthetic temporary failure",
                url: "https://provider.invalid/v1/responses",
                requestBodyValues: {},
                statusCode: 503,
                isRetryable: true
            }
        );
        let attempts = 0;
        const model = new MockLanguageModelV3(
            {
                doStream: async () => {
                    attempts += 1;
                    throw failure;
                }
            }
        );
        const { runtime, sleeps } = createRuntime();
        const executor = new AiSdkModelStreamExecutor(
            requestOptions(model),
            () => undefined,
            {
                replaySafe: true,
                policy: { ...defaultModelExecutionPolicy, maxRetries: 0 },
                runtime,
            }
        );
        const events = await collectEvents(executor);

        assert.equal(attempts, 1);
        assert.deepEqual(sleeps, []);
        assert.deepEqual(events, ["failed"]);
    }
);


test(
    "a stream failure after output is not replayed or duplicated",
    async () => {
        const failure = new APICallError(
            {
                message: "Synthetic connection failure",
                url: "https://provider.invalid/v1/responses",
                requestBodyValues: {},
                statusCode: 503,
                responseHeaders: { "retry-after": "1" },
                isRetryable: true
            }
        );
        let attempts = 0;
        const model = new MockLanguageModelV3(
            {
                doStream: async () => {
                    attempts += 1;
                    return {
                        stream: new ReadableStream<LanguageModelV3StreamPart>(
                            {
                                start(controller) {
                                    controller.enqueue({ type: "text-start", id: "text" });
                                    controller.enqueue({ type: "text-delta", id: "text", delta: "Partial writing" });
                                    controller.enqueue({ type: "error", error: failure });
                                    controller.close();
                                }
                            }
                        )
                    };
                }
            }
        );
        const { runtime, sleeps } = createRuntime();
        const executor = new AiSdkModelStreamExecutor(requestOptions(model), () => undefined, { replaySafe: true, runtime });
        const events = [];
        for await (const event of executor.stream(new AbortController().signal))
            events.push(event.type === "text" ? event.text : event.type);

        assert.equal(attempts, 1);
        assert.deepEqual(sleeps, []);
        assert.deepEqual(events, ["Partial writing", "failed"]);
    }
);


test(
    "partial tool input counts as output and prevents a retry",
    async () => {
        const failure = new APICallError(
            {
                message: "Synthetic connection failure",
                url: "https://provider.invalid/v1/responses",
                requestBodyValues: {},
                statusCode: 503,
                responseHeaders: { "retry-after": "1" },
                isRetryable: true
            }
        );
        let attempts = 0;
        const model = new MockLanguageModelV3(
            {
                doStream: async () => {
                    attempts += 1;
                    return {
                        stream: new ReadableStream<LanguageModelV3StreamPart>(
                            {
                                start(controller) {
                                    controller.enqueue({ type: "tool-input-start", id: "tool-call", toolName: "save_draft" });
                                    controller.enqueue({ type: "tool-input-delta", id: "tool-call", delta: "{\"title\":" });
                                    controller.enqueue({ type: "error", error: failure });
                                    controller.close();
                                }
                            }
                        )
                    };
                }
            }
        );
        const { runtime, sleeps } = createRuntime();
        const executor = new AiSdkModelStreamExecutor(requestOptions(model), () => undefined, { replaySafe: true, runtime });
        const events = await collectEvents(executor);

        assert.equal(attempts, 1);
        assert.deepEqual(sleeps, []);
        assert.deepEqual(events, ["failed"]);
    }
);


test(
    "a saved continuation is not retried even before output",
    async () => {
        const failure = new APICallError(
            {
                message: "Synthetic temporary failure",
                url: "https://provider.invalid/v1/responses",
                requestBodyValues: {},
                statusCode: 503,
                isRetryable: true
            }
        );
        let attempts = 0;
        const model = new MockLanguageModelV3(
            {
                doStream: async () => {
                    attempts += 1;
                    throw failure;
                }
            }
        );
        const { runtime, sleeps } = createRuntime();
        const executor = new AiSdkModelStreamExecutor(requestOptions(model), () => undefined, { replaySafe: false, runtime });
        const events = await collectEvents(executor);

        assert.equal(attempts, 1);
        assert.deepEqual(sleeps, []);
        assert.deepEqual(events, ["failed"]);
    }
);


test(
    "a first-chunk timeout retries once under fake time",
    async (context) => {
        context.mock.timers.enable({ apis: ["setTimeout"] });
        let attempts = 0;
        const model = new MockLanguageModelV3(
            {
                doStream: async ({ abortSignal }) => {
                    attempts += 1;
                    if (attempts === 1)
                        return {
                            stream: new ReadableStream<LanguageModelV3StreamPart>(
                                {
                                    start(controller) {
                                        abortSignal?.addEventListener("abort", () => controller.error(abortSignal.reason), { once: true });
                                    }
                                }
                            )
                        };

                    return {
                        stream: new ReadableStream<LanguageModelV3StreamPart>(
                            {
                                start(controller) {
                                    controller.enqueue({ type: "text-start", id: "text" });
                                    controller.enqueue({ type: "text-delta", id: "text", delta: "Recovered after timeout" });
                                    controller.enqueue(
                                        {
                                            type: "finish",
                                            finishReason: { unified: "stop", raw: undefined },
                                            usage: {
                                                inputTokens: { total: 1, noCache: 1, cacheRead: 0, cacheWrite: 0 },
                                                outputTokens: { total: 1, text: 1, reasoning: 0 },
                                            }
                                        }
                                    );
                                    controller.close();
                                }
                            }
                        )
                    };
                }
            }
        );
        const { runtime, sleeps } = createRuntime();
        const executor = new AiSdkModelStreamExecutor(
            requestOptions(model),
            () => undefined,
            {
                replaySafe: true,
                runtime,
                policy: { ...defaultModelExecutionPolicy, firstTokenTimeoutMs: 5, streamInactivityTimeoutMs: 5 },
            }
        );
        const eventsPromise = collectEvents(executor);

        await flushMicrotasks();
        assert.equal(attempts, 1);
        context.mock.timers.tick(5);
        await flushMicrotasks();
        const events = await eventsPromise;

        assert.equal(attempts, 2);
        assert.deepEqual(sleeps, [125]);
        assert.deepEqual(events, ["Recovered after timeout", "finished"]);
    }
);


test(
    "an idle timeout after the first token stops without a retry under fake time",
    async (context) => {
        context.mock.timers.enable({ apis: ["setTimeout"] });
        let attempts = 0;
        const model = new MockLanguageModelV3(
            {
                doStream: async ({ abortSignal }) => {
                    attempts += 1;
                    return {
                        stream: new ReadableStream<LanguageModelV3StreamPart>(
                            {
                                start(controller) {
                                    controller.enqueue({ type: "text-start", id: "text" });
                                    controller.enqueue({ type: "text-delta", id: "text", delta: "Partial writing" });
                                    abortSignal?.addEventListener("abort", () => controller.error(abortSignal.reason), { once: true });
                                }
                            }
                        )
                    };
                }
            }
        );
        const { runtime, sleeps } = createRuntime();
        const executor = new AiSdkModelStreamExecutor(
            requestOptions(model),
            () => undefined,
            {
                replaySafe: true,
                runtime,
                policy: { ...defaultModelExecutionPolicy, firstTokenTimeoutMs: 5, streamInactivityTimeoutMs: 5 },
            }
        );
        const eventsPromise = collectEvents(executor);

        await flushMicrotasks();
        assert.equal(attempts, 1);
        context.mock.timers.tick(5);
        await flushMicrotasks();
        const events = await eventsPromise;

        assert.equal(attempts, 1);
        assert.deepEqual(sleeps, []);
        assert.deepEqual(events, ["Partial writing", "aborted"]);
    }
);
