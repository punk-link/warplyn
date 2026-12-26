import type { ApplicationServices } from "../../../../src/application/application-services.js";
import assert from "node:assert/strict";
import test from "node:test";
import { APICallError } from "ai";
import { ModelRequestBudget } from "../../../../src/application/model-execution/budgets/model-request-budget.js";
import { runWithModelRequestBudget } from "../../../../src/application/model-execution/budgets/model-request-context.js";
import { budgetLanguageModel } from "../../../../src/infrastructure/model-execution/budgets/budgeted-language-model.js";
import { MockLanguageModelV3 } from "ai/test";
import type { LanguageModelV3StreamPart } from "@ai-sdk/provider";
import { AI_PROVIDER, APPLICATION_ERROR, type AssistantEvent } from "@skladno/shared";
import type { EditorialEngine as GenerationEngine } from "../../../../src/application/editorial/engine/ports/editorial-engine.js";
import type { AssistantAgent } from "../../../../src/application/assistant/agent/ports/assistant-agent.js";

type EditorialEngine = GenerationEngine & AssistantAgent;
import { AiSdkAssistantExecutor } from "../../../../src/infrastructure/assistant/ai-sdk-assistant-executor.js";
import { AiSdkEditorialEngine } from "../../../../src/infrastructure/editorial/engines/ai-sdk-editorial-engine.js";
import { CapabilityFixtureEngine, withService } from "../editorial-integration.test-utils.js";


// Product scenarios: editorial-workflows.assistant-request-proposal, editorial-workflows.assistant-request-recovery
for (const scope of ["article", "selection"] as const) {
    test(
        `a rejected replacement check preserves the ${scope} Proposal for review`,
        async () => {
            const engine = new CapabilityFixtureEngine([{ type: "completed", responseId: "proposal", text: "Clearer wording." }]);
            await withService(
                engine,
                async (_url, persistence, services) => {
                    const article = services.articles.createArticle({ title: "Synthetic", content: "Original wording." });
                    const requestScope = scope === "selection"
                        ? { kind: "selection" as const, baseRevisionId: article.currentRevisionId, startOffset: 0, endOffset: 17 }
                        : { kind: "article" as const, baseRevisionId: article.currentRevisionId };
                    const request = services.assistant.prepare(
                        {
                            kind: "new",
                            requestId: "verification",
                            articleId: article.id,
                            authorMessage: "Improve clarity.",
                            explicitSkillId: "flow_and_clarity",
                            scope: requestScope
                        }
                    );
                    const events: AssistantEvent[] = [];
                    for await (const event of services.assistant.stream(request, new AbortController().signal))
                        events.push(event);

                    assert.equal(events.at(-1)?.type, "completed");
                    assert.equal(persistence.assistant.getRequest(request.requestId)?.status, "completed");
                    assert.equal(persistence.editorialArtifacts.listEditorialArtifacts(article.id).length, 1);
                    assert.equal(
                        persistence.assistant.listMessages(article.id)
                            .find(
                                (message) => message.role === "assistant" &&
                message.requestId === request.requestId
                            )?.editCandidate,

                        undefined
                    );
                    assert.equal(services.articles.getArticle(article.id)?.currentRevisionId, article.currentRevisionId);
                },
                false,
                {
                    verify: async () => false,
                    verifyReplacement: async () => {
                        throw new Error("synthetic verification failure");
                    }
                }
            );
        }
    );
}


test(
    "an unavailable intent check does not authorize an untagged edit",
    async () => {
        const engine: EditorialEngine = {
            async *stream() {
                yield* [];
            },
            async *streamConversation() {
                yield* [];
            },
            async *streamAssistant(request) {
                assert.equal(request.initialActiveCapabilities, undefined);
                yield { type: "completed", responseId: "reply", text: "Please clarify the intended change." };
            },
        };
        await withService(
            engine,
            async (_url, persistence, services) => {
                const article = services.articles.createArticle({ title: "Synthetic", content: "Original wording." });
                const request = services.assistant.prepare(
                    {
                        kind: "new",
                        requestId: "intent",
                        articleId: article.id,
                        authorMessage: "Improve clarity.",
                        scope: {
                            kind: "article",
                            baseRevisionId: article.currentRevisionId
                        }
                    }
                );
                for await (const event of services.assistant.stream(request, new AbortController().signal))
                    void event;

                assert.equal(persistence.assistant.getRequest(request.requestId)?.status, "completed");
                assert.deepEqual(persistence.editorialArtifacts.listEditorialArtifacts(article.id), []);
                assert.equal(services.articles.getArticle(article.id)?.currentRevisionId, article.currentRevisionId);
            },
            false,
            {
                verify: async () => {
                    throw new Error("synthetic intent failure");
                }
            }
        );
    }
);


for (const duplicate of [false, true]) {
    test(
        `a single-Proposal run needs one model turn${duplicate ? " even with duplicate tool calls" : ""}`,
        async () => {
            let modelCalls = 0;
            const model = new MockLanguageModelV3(
                {
                    doStream: async () => {
                        modelCalls += 1;
                        assert.equal(modelCalls, 1, "No final reply call should be needed");
                        const stream = new ReadableStream<LanguageModelV3StreamPart>(
                            {
                                start(controller) {
                                    for (const id of duplicate ? ["first", "second"] : ["first"])
                                        controller.enqueue(
                                            {
                                                type: "tool-call",
                                                toolCallId: id,
                                                toolName: "generate_proposal",
                                                input: JSON.stringify({ operation: "flow_revision" })
                                            }
                                        );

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
                        );

                        return {
                            stream: stream
                        };
                    }
                }
            );
            const executor = new AiSdkAssistantExecutor({ languageModel: model, provider: AI_PROVIDER.OPENAI, storeResponses: false });
            const fixture = new CapabilityFixtureEngine([{ type: "completed", responseId: "proposal", text: "Clearer wording." }]);
            const engine: EditorialEngine = {
                stream: fixture.stream.bind(fixture),
                streamConversation: fixture.streamConversation.bind(fixture),
                streamAssistant: executor.stream.bind(executor)
            };
            await withService(
                engine,
                async (_url, persistence, services) => {
                    const article = services.articles.createArticle({ title: "Synthetic", content: "Original wording." });
                    const request = services.assistant.prepare(
                        {
                            kind: "new",
                            requestId: "single",
                            articleId: article.id,
                            authorMessage: "Improve clarity.",
                            explicitSkillId: "flow_and_clarity",
                            scope: {
                                kind: "article",
                                baseRevisionId: article.currentRevisionId
                            }
                        }
                    );
                    const events: AssistantEvent[] = [];
                    await runWithModelRequestBudget(
                        async () => {
                            for await (const event of services.assistant.stream(request, new AbortController().signal))
                                events.push(event);

                            const wrapped = budgetLanguageModel(model);
                            if (typeof wrapped === "string")
                                throw new Error("Expected explicit model");

                            const exhaustedPattern = /exhausted/;
                            await assert.rejects(async () => wrapped.doStream({ prompt: [] }), exhaustedPattern);
                        },
                        new ModelRequestBudget({ attempts: 1, corrections: 0, tokens: 1_000_000 })
                    );

                    assert.equal(events.at(-1)?.type, "completed");
                    assert.equal(fixture.requests.length, 1);
                    assert.equal(persistence.assistant.getRequest(request.requestId)?.status, "completed");
                    assert.equal(model.doStreamCalls.length, 1);
                    assert.equal(persistence.assistant.getRequest(request.requestId)?.executions?.length, 1);
                    assert.equal(persistence.editorialArtifacts.listEditorialArtifacts(article.id).length, 1);
                    assert.equal(services.articles.getArticle(article.id)?.currentRevisionId, article.currentRevisionId);
                },
                false
            );
        }
    );
}


test(
    "a pre-output provider retry persists one Proposal after recovery",
    async () => {
        let attempts = 0;
        const model = new MockLanguageModelV3(
            {
                doStream: async () => {
                    attempts += 1;
                    if (attempts === 1)
                        throw new APICallError(
                            {
                                message: "Synthetic temporary failure",
                                url: "https://provider.invalid/v1/responses",
                                requestBodyValues: {},
                                statusCode: 503,
                                isRetryable: true
                            }
                        );

                    const stream = new ReadableStream<LanguageModelV3StreamPart>(
                        {
                            start(controller) {
                                controller.enqueue({ type: "text-start", id: "text" });
                                controller.enqueue({ type: "text-delta", id: "text", delta: "Clearer wording." });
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
                    );

                    return {
                        stream: stream
                    };
                }
            }
        );
        const editorial = new AiSdkEditorialEngine({ provider: AI_PROVIDER.OPENAI, languageModel: model, storeResponses: false });
        const assistant = new CapabilityFixtureEngine([]);

        await withService(
            { editorial, assistant },
            async (_url, persistence, services) => {
                const article = services.articles.createArticle({ title: "Synthetic", content: "Original wording." });
                const request = services.assistant.prepare(
                    {
                        kind: "new",
                        requestId: "retry-once",
                        articleId: article.id,
                        authorMessage: "Improve clarity.",
                        explicitSkillId: "flow_and_clarity",
                        scope: { kind: "article", baseRevisionId: article.currentRevisionId }
                    }
                );
                const events: AssistantEvent[] = [];
                for await (const event of services.assistant.stream(request, new AbortController().signal))
                    events.push(event);

                assert.equal(events.at(-1)?.type, "completed");
                assert.equal(attempts, 2);
                assert.equal(persistence.assistant.getRequest(request.requestId)?.status, "completed");
                assert.equal(persistence.editorialArtifacts.listEditorialArtifacts(article.id).length, 1);
                assert.equal(services.articles.getArticle(article.id)?.currentRevisionId, article.currentRevisionId);
            },
            false
        );
    }
);


// Product scenario: editorial-workflows.assistant-request-timeout
for (const stage of ["replacement", "intent"] as const) {
    test(
        `the request deadline includes ${stage} verification and discards late completion`,
        async (context) => {
            let release: () => void = () => undefined;
            let started: () => void = () => undefined;
            const pending = new Promise<void>(
                (resolve) => {
                    release = resolve;
                }
            );
            const entered = new Promise<void>(
                (resolve) => {
                    started = resolve;
                }
            );
            let providerSignal: AbortSignal | undefined;
            const wait = async (signal: AbortSignal) => {
                providerSignal = signal;
                started();
                await pending;

                return true;
            };
            const engine = new CapabilityFixtureEngine([{ type: "completed", responseId: "proposal", text: "Clearer wording." }]);
            await withService(
                engine,
                async (_url, persistence, services) => {
                    const { article, request } = prepareCompletionDeadline(services, stage);
                    context.mock.timers.enable({ apis: ["setTimeout"] });
                    const completion = (async () => {
                        for await (const event of services.assistant.stream(request, new AbortController().signal))
                            assert.notEqual(event.type, "completed");
                    })();
                    const boundedVerdict = completion.then(() => "completed", (error: unknown) => error);
                    await entered;
                    context.mock.timers.tick(120_000);
                    await new Promise<void>((resolve) => setImmediate(resolve));
                    const aborted = providerSignal?.aborted;
                    release();
                    const result = await boundedVerdict;
                    context.mock.timers.reset();
                    assert.equal(aborted, true, "The active completion check must be aborted by the deadline");
                    assert.ok(result && typeof result === "object" && "code" in result);
                    assert.equal(result.code, APPLICATION_ERROR.ASSISTANT_REQUEST_TIMED_OUT);
                    assert.equal(persistence.assistant.getRequest(request.requestId)?.errorCode, APPLICATION_ERROR.ASSISTANT_REQUEST_TIMED_OUT);
                    await new Promise<void>((resolve) => setImmediate(resolve));
                    assert.deepEqual(persistence.editorialArtifacts.listEditorialArtifacts(article.id), []);
                    assert.equal(services.articles.getArticle(article.id)?.currentRevisionId, article.currentRevisionId);
                },
                false,
                {
                    verify: async (_message, _capability, _input, signal) => stage === "intent" ? wait(signal) : true,
                    verifyReplacement: async (_message, _source, _replacement, _target, signal) => stage === "replacement" ? wait(signal) : true,
                }
            );
        }
    );
}


test(
    "supporting descriptions cannot extend or fail a committed Assistant request",
    async (context) => {
        let release: (description: string) => void = () => undefined;
        const pending = new Promise<string>(
            (resolve) => {
                release = resolve;
            }
        );
        const engine = new CapabilityFixtureEngine([{ type: "completed", responseId: "proposal", text: "Clearer wording." }]);
        await withService(
            engine,
            async (_url, persistence, services) => {
                persistence.settings.saveSetting("application-general", { interfaceLocale: "es" });
                const { article, request } = prepareBackgroundDescription(services);
                const controller = new AbortController();
                context.mock.timers.enable({ apis: ["setTimeout"] });
                const events: AssistantEvent[] = [];
                for await (const event of services.assistant.stream(request, controller.signal))
                    events.push(event);

                assert.equal(events.at(-1)?.type, "completed");
                assert.equal(services.articles.getArticle(article.id)?.currentRevision.content, "Clearer wording.");
                assert.equal(services.articles.getArticle(article.id)?.currentRevision.description, undefined);
                context.mock.timers.tick(120_000);
                controller.abort();
                release("Improved clarity");
                await new Promise<void>((resolve) => setImmediate(resolve));
                context.mock.timers.reset();
                assert.equal(persistence.assistant.getRequest(request.requestId)?.status, "completed");
                assert.equal(services.articles.getArticle(article.id)?.currentRevision.description, "Improved clarity");
            },
            false,
            { verify: async () => true, verifyReplacement: async () => true },
            undefined,
            {
                generate: async (_before, _after, locale) => {
                    assert.equal(locale, "es");
                    return pending;
                }
            }
        );
    }
);


test(
    "delivering a committed completion cannot turn it into a cancelled request",
    async (context) => {
        const engine = new CapabilityFixtureEngine([{ type: "completed", responseId: "proposal", text: "Clearer wording." }]);
        await withService(
            engine,
            async (_url, persistence, services) => {
                const article = services.articles.createArticle({ title: "Synthetic", content: "Original wording." });
                const request = services.assistant.prepare(
                    {
                        kind: "new",
                        requestId: "delivered",
                        articleId: article.id,
                        authorMessage: "Improve clarity.",
                        explicitSkillId: "flow_and_clarity",
                        scope: {
                            kind: "article",
                            baseRevisionId: article.currentRevisionId
                        }
                    }
                );
                const controller = new AbortController();
                context.mock.timers.enable({ apis: ["setTimeout"] });
                let completed = false;
                for await (const event of services.assistant.stream(request, controller.signal)) {
                    if (event.type === "completed") {
                        completed = true;
                        context.mock.timers.tick(120_000);
                        controller.abort();
                    }
                }

                context.mock.timers.reset();
                assert.equal(completed, true);
                assert.equal(persistence.assistant.getRequest(request.requestId)?.status, "completed");
                assert.equal(persistence.editorialArtifacts.listEditorialArtifacts(article.id).length, 1);
            },
            false
        );
    }
);


test(
    "an interruption after tool execution stops without replay or partial persistence",
    async () => {
        const fixture = new CapabilityFixtureEngine([{ type: "completed", responseId: "proposal", text: "Clearer wording." }]);
        const interruption = new Error("synthetic interruption after tool");
        let turns = 0;
        const engine: EditorialEngine = {
            stream: fixture.stream.bind(fixture),
            streamConversation: fixture.streamConversation.bind(fixture),
            async *streamAssistant(request, signal) {
                turns++;
                const tool = request.tools.find((candidate) => candidate.capability === "generate_proposal");
                assert.ok(tool);
                await tool.execute({ operation: "flow_revision" }, signal);
                throw interruption;
            },
        };
        await withService(
            engine,
            async (_url, persistence, services) => {
                const article = services.articles.createArticle({ title: "Synthetic", content: "Original wording." });
                const request = services.assistant.prepare(
                    {
                        kind: "new",
                        requestId: "interrupted-tool",
                        articleId: article.id,
                        authorMessage: "Improve clarity.",
                        explicitSkillId: "flow_and_clarity",
                        scope: { kind: "article", baseRevisionId: article.currentRevisionId }
                    }
                );
                await assert.rejects(
                    async () => {
                        for await (const event of services.assistant.stream(request, new AbortController().signal))
                            assert.notEqual(event.type, "completed");
                    },
                    interruption
                );
                assert.equal(turns, 1);
                assert.equal(fixture.requests.length, 1);
                assert.equal(persistence.editorialArtifacts.listEditorialArtifacts(article.id).length, 0);
            },
            false
        );
    }
);


test(
    "conflicting artifact calls fail before a second generation and persist no Proposal",
    async () => {
        const fixture = new CapabilityFixtureEngine([{ type: "completed", responseId: "proposal", text: "Clearer wording." }]);
        const engine: EditorialEngine = {
            stream: fixture.stream.bind(fixture),
            streamConversation: fixture.streamConversation.bind(fixture),
            async *streamAssistant(request, signal) {
                const tool = request.tools.find((candidate) => candidate.capability === "generate_proposal");
                assert.ok(tool);
                await tool.execute({ operation: "flow_revision" }, signal);
                await tool.execute({ operation: "thesis_to_narrative" }, signal);
                yield { type: "completed", responseId: "reply", text: "Prepared." };
            },
        };
        await withService(
            engine,
            async (_url, persistence, services) => {
                const article = services.articles.createArticle({ title: "Synthetic", content: "Original wording." });
                const request = services.assistant.prepare(
                    {
                        kind: "new",
                        requestId: "conflicting",
                        articleId: article.id,
                        authorMessage: "Improve clarity.",
                        explicitSkillId: "flow_and_clarity",
                        scope: {
                            kind: "article",
                            baseRevisionId: article.currentRevisionId
                        }
                    }
                );
                await assert.rejects(
                    async () => {
                        for await (const event of services.assistant.stream(request, new AbortController().signal))
                            assert.notEqual(event.type, "completed");
                    },
                    { code: "invalid_output" }
                );
                assert.equal(fixture.requests.length, 1);
                assert.deepEqual(persistence.editorialArtifacts.listEditorialArtifacts(article.id), []);
                assert.equal(services.articles.getArticle(article.id)?.currentRevisionId, article.currentRevisionId);
            },
            false
        );
    }
);


function prepareCompletionDeadline(services: ApplicationServices, stage: string) {
    const article = services.articles.createArticle({ title: "Synthetic", content: "Original wording." });
    services.assistant.setEditMode(article.id, "direct");
    const request = services.assistant.prepare(
        {
            kind: "new",
            requestId: "deadline",
            articleId: article.id,
            authorMessage: "Improve clarity.",
            ...(stage === "intent" ? {} : { explicitSkillId: "flow_and_clarity" }),
            scope: { kind: "article", baseRevisionId: article.currentRevisionId },
        }
    );

    return { article, request };
}


function prepareBackgroundDescription(services: ApplicationServices) {
    const article = services.articles.createArticle({ title: "Synthetic", content: "Original wording." });
    services.assistant.setEditMode(article.id, "direct");
    const request = services.assistant.prepare(
        {
            kind: "new",
            requestId: "background-description",
            articleId: article.id,
            authorMessage: "Improve clarity.",
            explicitSkillId: "flow_and_clarity",
            scope: { kind: "article", baseRevisionId: article.currentRevisionId },
        }
    );

    return { article, request };
}
