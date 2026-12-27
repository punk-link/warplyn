import assert from "node:assert/strict";
import test from "node:test";
import { MockLanguageModelV3 } from "ai/test";
import type { LanguageModelV3StreamPart } from "@ai-sdk/provider";
import { AI_PROVIDER, defaultModelExecutionPolicy, type AiProvider } from "@skladno/shared";
import { z } from "zod";

import { ArticleService } from "../../../../src/application/articles/services/article-service.js";
import {
    AiSdkRevisionDescriptionGeneratorAdapter,
} from "../../../../src/infrastructure/editorial/adapters/metadata/ai-sdk-revision-description-generator-adapter.js";
import { openDatabase } from "../../../../src/infrastructure/persistence/database/database.js";
import { createTestPersistence } from "../../../../test-support/create-test-persistence.js";
import { generated } from "../../../../test-support/effective-model-call-fixture-utils.js";
import { createProviderModel } from "../../../../src/infrastructure/editorial/adapters/providers/provider-model.js";
import { AiSdkModelStreamExecutor } from "../../../../src/infrastructure/model-execution/invocation/ai-sdk-model-stream-executor.js";
import {
    getContinuationToken,
    getEditorialProviderOptions,
    getSupportingTextProviderOptions,
    isAcceptedFinish,
} from "../../../../src/infrastructure/model-execution/providers/ai-sdk-provider.js";
import { AiSdkStructuredModelExecutor } from "../../../../src/infrastructure/model-execution/invocation/ai-sdk-structured-model-executor.js";
import { AiSdkTextModelExecutor } from "../../../../src/infrastructure/model-execution/invocation/ai-sdk-text-model-executor.js";


const syntheticEvidenceKind = "synthetic";
const structuredTitleFieldPattern = /title/;
const structuredRevisionFieldPattern = /revision/;
const scriptedStructuredOutput = '{"title":"Synthetic title","revision":3}';
const providerProfiles: { name: string; provider: AiProvider; model: string; response: unknown; lengthResponse: unknown }[] = [
    {
        name: "OpenAI Responses",
        provider: AI_PROVIDER.OPENAI,
        model: "gpt-5.6",
        response: createResponsesResponse("gpt-5.6"),
        lengthResponse: createResponsesResponse("gpt-5.6", true)
    },
    {
        name: "Anthropic Messages",
        provider: AI_PROVIDER.ANTHROPIC,
        model: "claude-sonnet-4-5",
        response: createAnthropicResponse("end_turn"),
        lengthResponse: createAnthropicResponse("max_tokens")
    },
    {
        name: "Google Generative AI",
        provider: AI_PROVIDER.GOOGLE,
        model: "gemini-3-flash",
        response: createGoogleResponse("STOP"),
        lengthResponse: createGoogleResponse("MAX_TOKENS")
    },
    {
        name: "xAI Responses",
        provider: AI_PROVIDER.XAI,
        model: "grok-4.6",
        response: createResponsesResponse("grok-4.6"),
        lengthResponse: createXaiLengthResponse("grok-4.6")
    },
    {
        name: "DeepSeek chat",
        provider: AI_PROVIDER.DEEPSEEK,
        model: "deepseek-v4-flash",
        response: createDeepSeekResponse("stop"),
        lengthResponse: createDeepSeekResponse("length")
    },
    {
        name: "OpenCode Zen Responses route",
        provider: AI_PROVIDER.OPENCODE,
        model: "opencode/gpt-5.6",
        response: createResponsesResponse("gpt-5.6"),
        lengthResponse: createResponsesResponse("gpt-5.6", true)
    },
];


interface ScriptedFetchCall {
    url: string;
    body: unknown;
    signal: AbortSignal | null | undefined;
}


function createResponsesResponse(model: string, lengthFinish = false): Record<string, unknown> {
    const response: Record<string, unknown> = {
        id: "synthetic-response",
        object: "response",
        created_at: 1,
        status: "completed",
        model,
        output: [
            {
                type: "message",
                id: "synthetic-message",
                role: "assistant",
                status: "completed",
                content: [{ type: "output_text", text: scriptedStructuredOutput, annotations: [] }]
            }
        ],
        usage: {
            input_tokens: 2,
            output_tokens: 3,
            total_tokens: 5,
            input_tokens_details: { cached_tokens: 0 },
            output_tokens_details: { reasoning_tokens: 0 }
        },
    };

    if (lengthFinish) {
        response.status = "incomplete";
        response.incomplete_details = { reason: "max_output_tokens" };
    }

    return response;
}


function createAnthropicResponse(stopReason: string) {
    return {
        type: "message",
        id: "synthetic-message",
        role: "assistant",
        model: "claude-sonnet-4-5",
        content: [{ type: "text", text: scriptedStructuredOutput }],
        stop_reason: stopReason,
        stop_sequence: null,
        usage: { input_tokens: 2, output_tokens: 3, cache_creation_input_tokens: 0, cache_read_input_tokens: 0 },
    };
}


function createGoogleResponse(finishReason: string) {
    return {
        responseId: "synthetic-response",
        candidates: [
            {
                content: { role: "model", parts: [{ text: scriptedStructuredOutput }] },
                finishReason
            }
        ],
        usageMetadata: { promptTokenCount: 2, candidatesTokenCount: 3, totalTokenCount: 5 },
    };
}


function createXaiLengthResponse(model: string) {
    return {
        id: "synthetic-response",
        object: "response",
        created_at: 1,
        status: "length",
        model,
        output: [
            {
                type: "message",
                id: "synthetic-message",
                role: "assistant",
                status: "completed",
                content: [{ type: "output_text", text: scriptedStructuredOutput, annotations: [] }]
            }
        ],
        usage: { input_tokens: 2, output_tokens: 3, total_tokens: 5 },
    };
}


function createDeepSeekResponse(finishReason: string) {
    return {
        id: "synthetic-response",
        object: "chat.completion",
        created: 1,
        model: "deepseek-v4-flash",
        choices: [{ index: 0, message: { role: "assistant", content: scriptedStructuredOutput }, finish_reason: finishReason }],
        usage: { prompt_tokens: 2, completion_tokens: 3, total_tokens: 5 },
    };
}


function createScriptedFetch(response: unknown, calls: ScriptedFetchCall[]): typeof globalThis.fetch {
    return async (input, init) => {
        const body = typeof init?.body === "string" ? JSON.parse(init.body) as unknown : undefined;
        calls.push({ url: input instanceof Request ? input.url : String(input), body, signal: init?.signal });
        return new Response(JSON.stringify(response), { status: 200, headers: { "content-type": "application/json" } });
    };
}


function createDeferred<T>() {
    let resolvePromise!: (value: T) => void;
    const promise = new Promise<T>(
        (resolve) => {
            resolvePromise = resolve;
        }
    );
    return { promise, resolve: resolvePromise };
}


function createFinishModel(finishReason: "stop" | "tool-calls" | "length" | "content-filter" | "error" | "other") {
    return new MockLanguageModelV3(
        {
            doStream: {
                stream: new ReadableStream<LanguageModelV3StreamPart>(
                    {
                        start(controller) {
                            controller.enqueue({ type: "text-start", id: "synthetic-text" });
                            controller.enqueue({ type: "text-delta", id: "synthetic-text", delta: "Synthetic provider output" });
                            controller.enqueue({ type: "text-end", id: "synthetic-text" });
                            controller.enqueue(
                                {
                                    type: "finish",
                                    finishReason: { unified: finishReason, raw: `scripted-${finishReason}` },
                                    usage: {
                                        inputTokens: { total: 2, noCache: 2, cacheRead: 0, cacheWrite: 0 },
                                        outputTokens: { total: 3, text: 3, reasoning: 0 },
                                    }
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


for (const profile of providerProfiles) {
    test(
        `scripted ${profile.name} adapter accepts the structured SDK contract`,
        async () => {
            const calls: ScriptedFetchCall[] = [];
            const model = createProviderModel(
                { provider: profile.provider, model: profile.model, apiKey: "synthetic-key" },
                createScriptedFetch(profile.response, calls)
            );
            const schema = z.object({ title: z.string(), revision: z.number().int() }).strict();
            const executor = new AiSdkStructuredModelExecutor(model, getSupportingTextProviderOptions(profile.provider));

            const result = await executor.generate({ prompt: "Synthetic request", signal: new AbortController().signal, schema });
            const request = calls[0];

            assert.deepEqual(result.output, { title: "Synthetic title", revision: 3 });
            assert.equal(result.finishReason, "stop");
            assert.equal(calls.length, 1);
            assert.ok(request?.signal);
            const requestJson = JSON.stringify(request?.body ?? {});
            assert.match(requestJson, structuredTitleFieldPattern);
            assert.match(requestJson, structuredRevisionFieldPattern);
            if (profile.provider === AI_PROVIDER.OPENAI) {
                assert.ok(request?.body && typeof request.body === "object" && "store" in request.body);
                assert.equal((request.body as { store: boolean }).store, false);
            }
        }
    );

    test(
        `scripted ${profile.name} adapter preserves a length finish`,
        async () => {
            const calls: ScriptedFetchCall[] = [];
            const model = createProviderModel(
                { provider: profile.provider, model: profile.model, apiKey: "synthetic-key" },
                createScriptedFetch(profile.lengthResponse, calls)
            );
            const executor = new AiSdkStructuredModelExecutor(model, getSupportingTextProviderOptions(profile.provider));
            const result = await executor.generate(
                {
                    prompt: "Synthetic request",
                    signal: new AbortController().signal,
                    schema: z.object({ title: z.string(), revision: z.number().int() }).strict()
                }
            );

            assert.equal(result.finishReason, "length");
            assert.equal(isAcceptedFinish(result.finishReason), false);
            assert.equal(calls.length, 1);
        }
    );
}


for (const reason of ["stop", "tool-calls", "length", "content-filter", "error", "other"] as const) {
    test(
        `scripted stream preserves the ${reason} finish reason`,
        async () => {
            const model = createFinishModel(reason);
            const executor = new AiSdkModelStreamExecutor(
                {
                    model,
                    prompt: "Synthetic request",
                    abortSignal: new AbortController().signal,
                    onError: () => undefined
                },
                () => undefined,
                { replaySafe: false }
            );
            const events = [];
            for await (const event of executor.stream(new AbortController().signal))
                events.push(event);

            const finish = events.find((event) => event.type === "finished");
            assert.ok(finish && finish.type === "finished");
            assert.equal(finish.finishReason, reason);
            assert.equal(isAcceptedFinish(reason), reason === "stop" || reason === "tool-calls");
        }
    );
}


test(
    "scripted OpenAI response storage stays opt-in and continuation is scoped",
    async () => {
        const calls: ScriptedFetchCall[] = [];
        const responseMetadata = { openai: { responseId: "synthetic-response" } };
        const model = createProviderModel(
            { provider: AI_PROVIDER.OPENAI, model: "gpt-5.6", apiKey: "synthetic-key" },
            createScriptedFetch(createResponsesResponse("gpt-5.6"), calls)
        );
        const signal = new AbortController().signal;
        const disabled = getEditorialProviderOptions(
            {
                provider: AI_PROVIDER.OPENAI,
                storeResponses: false,
                previousResponseId: "stale-synthetic-response"
            }
        );

        await new AiSdkTextModelExecutor(model, disabled).generate({ prompt: "Synthetic request", signal });

        assert.ok(calls[0]?.body && typeof calls[0].body === "object" && "store" in calls[0].body);
        assert.equal((calls[0].body as { store: boolean }).store, false);
        assert.equal("previous_response_id" in (calls[0].body as object), false);
        assert.equal(getContinuationToken({ provider: AI_PROVIDER.OPENAI, storeResponses: false, metadata: responseMetadata }), undefined);

        const enabled = getEditorialProviderOptions(
            {
                provider: AI_PROVIDER.OPENAI,
                storeResponses: true,
                previousResponseId: "synthetic-previous-response"
            }
        );
        await new AiSdkTextModelExecutor(model, enabled).generate({ prompt: "Synthetic request", signal });

        assert.ok(calls[1]?.body && typeof calls[1].body === "object" && "store" in calls[1].body);
        const storedBody = calls[1].body as { store: boolean; previous_response_id?: string };
        assert.equal(storedBody.store, true);
        assert.equal(storedBody.previous_response_id, "synthetic-previous-response");
        assert.equal(
            getContinuationToken({ provider: AI_PROVIDER.OPENAI, storeResponses: true, metadata: responseMetadata }),
            "synthetic-response"
        );
        assert.equal(
            getEditorialProviderOptions(
                {
                    provider: AI_PROVIDER.ANTHROPIC,
                    storeResponses: true,
                    previousResponseId: "synthetic-previous-response"
                }
            ),
            undefined
        );
    }
);


test(
    "cancellation aborts a scripted provider call without another attempt",
    async () => {
        const started = createDeferred<void>();
        const controller = new AbortController();
        let attempts = 0;
        let cancellationObserved = false;
        const scriptedFetch: typeof globalThis.fetch = async (_input, init) => {
            attempts += 1;
            started.resolve(undefined);
            return new Promise<Response>(
                (_resolve, reject) => {
                    const signal = init?.signal;
                    if (!signal) {
                        reject(new Error("Scripted provider did not receive an abort signal."));
                        return;
                    }

                    if (signal.aborted) {
                        cancellationObserved = true;
                        reject(signal.reason);
                        return;
                    }

                    signal.addEventListener(
                        "abort",
                        () => {
                            cancellationObserved = true;
                            reject(signal.reason);
                        },
                        { once: true }
                    );
                }
            );
        };
        const model = createProviderModel({ provider: AI_PROVIDER.OPENAI, model: "gpt-5.6", apiKey: "synthetic-key" }, scriptedFetch);
        const operation = new AiSdkStructuredModelExecutor(
            model,
            undefined,
            undefined,
            { ...defaultModelExecutionPolicy, maxRetries: 3 }
        ).generate(
            {
                prompt: "Synthetic request",
                signal: controller.signal,
                schema: z.object({ title: z.string() })
            }
        );

        await started.promise;
        controller.abort(new Error("Synthetic cancellation"));

        await assert.rejects(operation);
        assert.equal(attempts, 1);
        assert.equal(cancellationObserved, true);
    }
);


test(
    "a slow connection does not delay a healthy connection or an independent Draft save",
    async (context) => {
        const database = openDatabase(":memory:");
        context.after(() => database.close());
        const persistence = createTestPersistence(database);
        const article = persistence.articleService.createArticle({ title: "Synthetic Article", content: "Original text" });
        const slowStarted = createDeferred<void>();
        const releaseSlow = createDeferred<void>();
        const slowFinished = createDeferred<void>();
        const events: string[] = [];
        let slowStartedAt: number | undefined;
        let slowCompletedAt: number | undefined;
        const slowModel = new MockLanguageModelV3(
            {
                doGenerate: async () => {
                    events.push("slow-started");
                    slowStartedAt = performance.now();
                    slowStarted.resolve(undefined);
                    await releaseSlow.promise;
                    events.push("slow-completed");
                    slowCompletedAt = performance.now();
                    slowFinished.resolve(undefined);

                    return generated("Synthetic revision description");
                }
            }
        );
        const service = new ArticleService(
            persistence.articles,
            persistence.assistant,
            undefined,
            () => new AiSdkRevisionDescriptionGeneratorAdapter(slowModel, getSupportingTextProviderOptions(AI_PROVIDER.ANTHROPIC))
        );
        const slowSubmittedAt = performance.now();
        const revision = await service.saveRevisionWithDescription(
            article.id,
            { baseRevisionId: article.currentRevisionId, content: "Updated text" },
            new AbortController().signal
        );

        try {
            await slowStarted.promise;
            const healthyStartedAt = createDeferred<number>();
            const healthyModel = new MockLanguageModelV3(
                {
                    doGenerate: async () => {
                        events.push("healthy-started");
                        healthyStartedAt.resolve(performance.now());
                        return generated("Healthy connection completed");
                    }
                }
            );
            const healthySubmittedAt = performance.now();
            const healthy = await new AiSdkTextModelExecutor(
                healthyModel,
                getSupportingTextProviderOptions(AI_PROVIDER.OPENAI)
            ).generate(
                {
                    prompt: "Synthetic request",
                    signal: new AbortController().signal
                }
            );
            const healthyCompletedAt = performance.now();
            events.push("healthy-completed");
            const healthyModelStartedAt = await healthyStartedAt.promise;

            const draftSavedAt = performance.now();
            const draft = service.saveDraft(article.id, { baseRevisionId: revision.id, content: "Draft saved independently" });
            events.push("draft-saved");
            assert.equal(draft.content, "Draft saved independently");
            assert.equal(persistence.articles.getArticle(article.id)?.draft?.content, "Draft saved independently");
            assert.equal(healthy.text, "Healthy connection completed");
            assert.equal(slowCompletedAt, undefined);

            context.diagnostic(
                JSON.stringify(
                    {
                        evidence: syntheticEvidenceKind,
                        slowSubmitToStartMs: Number((slowStartedAt! - slowSubmittedAt).toFixed(1)),
                        healthySubmitToStartMs: Number((healthyModelStartedAt - healthySubmittedAt).toFixed(1)),
                        healthyCompleteWhileSlowPending: healthyCompletedAt < draftSavedAt && slowCompletedAt === undefined,
                        draftSavedWhileSlowPending: slowCompletedAt === undefined,
                    }
                )
            );
            assert.deepEqual(events, ["slow-started", "healthy-started", "healthy-completed", "draft-saved"]);
        } finally {
            releaseSlow.resolve(undefined);
            await slowFinished.promise;
            await new Promise<void>((resolve) => setImmediate(resolve));
        }
    }
);
