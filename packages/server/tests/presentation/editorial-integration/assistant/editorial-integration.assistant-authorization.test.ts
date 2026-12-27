import assert from "node:assert/strict";
import test from "node:test";
import { MockLanguageModelV3 } from "ai/test";
import { AI_PROVIDER, APPLICATION_ERROR } from "@skladno/shared";
import { ApplicationServiceError } from "../../../../src/application/errors/application-service-error.js";
import { ModelExecutionError } from "../../../../src/application/model-execution/errors/model-execution-error.js";
import { MODEL_EXECUTION_ERROR } from "../../../../src/application/model-execution/errors/model-execution-errors.js";
import { AiSdkAssistantExecutor } from "../../../../src/infrastructure/assistant/ai-sdk-assistant-executor.js";
import { CapabilityFixtureEngine, withService } from "../editorial-integration.test-utils.js";

test(
    "a hidden registered tool cannot execute in a selection request",
    async () => {
        let calls = 0;
        const model = new MockLanguageModelV3(
            {
                doStream: {
                    stream: new ReadableStream(
                        {
                            start(controller) {
                                controller.enqueue({ type: "tool-call", toolCallId: "hidden", toolName: "rename_article", input: '{"title":"Injected"}' });
                                controller.enqueue(
                                    {
                                        type: "finish",
                                        finishReason: { unified: "tool-calls", raw: undefined },
                                        usage: {
                                            inputTokens: { total: 1, noCache: 1, cacheRead: 0, cacheWrite: 0 },
                                            outputTokens: { total: 1, text: 1, reasoning: 0 },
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
        const executor = new AiSdkAssistantExecutor({ languageModel: model, provider: AI_PROVIDER.OPENAI, storeResponses: false });
        const eventTypes: string[] = [];
        await assert.rejects(
            async () => {
                for await (const event of executor.stream(
                    {
                        message: "Improve selection",
                        article: "",
                        scope: "selection",
                        instructions: [],
                        history: [],
                        skills: [],
                        tools: [
                            {
                                capability: "rename_article",
                                description: "Rename",
                                input: "title",
                                execution: "action",
                                execute: async () => {
                                    calls += 1;
                                    return {};
                                }
                            }
                        ],
                    },
                    new AbortController().signal
                ))
                    eventTypes.push(event.type);
            },
            (error: unknown) => error instanceof ModelExecutionError && error.code === MODEL_EXECUTION_ERROR.INVALID_OUTPUT
        );
        assert.equal(eventTypes.includes("completed"), false);
        assert.equal(calls, 0);
    }
);

for (const mismatch of ["intent", "arguments"] as const) {
    test(
        `a mutation with mismatched exact ${mismatch} has no effects`,
        async () => {
            const engine = new CapabilityFixtureEngine([], "rename_article", { title: "Unexpected title" });
            let checks = 0;
            await withService(
                engine,
                async (_url, persistence, services) => {
                    const article = services.articles.createArticle({ title: "Synthetic", content: "Original wording." });
                    const request = services.assistant.prepare(
                        {
                            kind: "new",
                            requestId: "denied",
                            articleId: article.id,
                            authorMessage: mismatch === "intent" ? "Explain titles" : "Rename to Expected title",
                            scope: { kind: "article", baseRevisionId: article.currentRevisionId },
                        }
                    );
                    const eventTypes: string[] = [];
                    await assert.rejects(
                        async () => {
                            for await (const event of services.assistant.stream(request, new AbortController().signal))
                                eventTypes.push(event.type);
                        },
                        (error: unknown) => error instanceof ApplicationServiceError && error.code === APPLICATION_ERROR.INVALID_REQUEST
                    );
                    assert.equal(eventTypes.includes("completed"), false);
                    assert.equal(checks, 1);
                    assert.equal(services.articles.getArticle(article.id)?.title, "Synthetic");
                    assert.equal(services.articles.getArticle(article.id)?.currentRevisionId, article.currentRevisionId);
                    assert.deepEqual(persistence.editorialArtifacts.listEditorialArtifacts(article.id), []);
                    assert.deepEqual(request.execution.pendingActions, []);
                },
                false,
                {
                    verify: async (message, action, input) => {
                        if (action !== "rename_article")
                            return false;

                        checks += 1;
                        assert.equal(action, "rename_article");
                        assert.deepEqual(input, { title: "Unexpected title" });

                        return message === "Rename to Expected title" && input.title === "Expected title";
                    }
                }
            );
        }
    );
}

test(
    "a changed base Revision prevents a staged mutation from committing",
    async () => {
        const engine = new CapabilityFixtureEngine([], "rename_article", { title: "Unexpected title" });
        await withService(
            engine,
            async (_url, persistence, services) => {
                const article = services.articles.createArticle({ title: "Synthetic", content: "Original wording." });
                const request = services.assistant.prepare(
                    {
                        kind: "new",
                        requestId: "stale",
                        articleId: article.id,
                        authorMessage: "Rename this",
                        scope: { kind: "article", baseRevisionId: article.currentRevisionId },
                    }
                );
                const revision = persistence.articles.saveRevision(
                    article.id,
                    {
                        baseRevisionId: article.currentRevisionId,
                        content: "Later Author wording.",
                    }
                );
                const eventTypes: string[] = [];
                await assert.rejects(
                    async () => {
                        for await (const event of services.assistant.stream(request, new AbortController().signal))
                            eventTypes.push(event.type);
                    },
                    (error: unknown) => error instanceof ApplicationServiceError && error.code === APPLICATION_ERROR.REVISION_CONFLICT
                );
                assert.equal(eventTypes.includes("completed"), false);
                assert.equal(services.articles.getArticle(article.id)?.title, "Synthetic");
                assert.equal(services.articles.getArticle(article.id)?.currentRevisionId, revision.id);
                assert.deepEqual(persistence.editorialArtifacts.listEditorialArtifacts(article.id), []);
            },
            false,
            { verify: async () => true }
        );
    }
);
