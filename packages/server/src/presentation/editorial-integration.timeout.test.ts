import assert from "node:assert/strict";
import test from "node:test";
import { APPLICATION_ERROR, HTTP_METHOD, type AssistantEvent } from "@skladno/shared";

import type { EditorialEngine as GenerationEngine } from "../application/editorial/engine/editorial-engine.js";
import type { AssistantAgent } from "../application/assistant/agent/assistant-agent.js";
import { EDITORIAL_ENGINE_EVENT } from "../application/editorial/engine/editorial-engine-events.js";

type EditorialEngine = GenerationEngine & AssistantAgent;
import { withService } from "./editorial-integration.test-utils.js";


// Product scenario: editorial-workflows.assistant-request-timeout
for (const minutes of [undefined, 3]) {
    test(
        `Assistant enforces ${minutes ?? 2} minute deadline and discards late translation output`,
        async (context) => {
            let release: () => void = () => undefined;
            let started: () => void = () => undefined;
            let providerSignal: AbortSignal | undefined;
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
            const engine: EditorialEngine = {
                async *stream(_request, signal) {
                    providerSignal = signal;
                    started();
                    await pending;
                    yield { type: "completed", responseId: "late", text: "Hola", translation: { targetLanguage: "Spanish", protectedSpans: [], title: "Prueba" } };
                },
                async *streamConversation() {
                    yield* [];
                },
                async *streamAssistant(request, signal) {
                    const translate = request.tools.find((tool) => tool.capability === "translate");
                    assert.ok(translate);
                    await translate.execute({ targetLanguage: "Spanish" }, signal);
                    yield { type: "completed", responseId: "assistant", text: "Ready" };
                },
            };
            await withService(
                engine,
                async (_url, persistence, services) => {
                    if (minutes !== undefined)
                        persistence.settings.saveSetting("application-general", { assistantRequestTimeoutMinutes: minutes });

                    const article = services.articles.createArticle({ title: "Test", content: "Hello" });
                    const request = services.assistant.prepare(
                        {
                            kind: "new",
                            requestId: "deadline",
                            articleId: article.id,
                            authorMessage: "Translate to Spanish",
                            scope: {
                                kind: "article",
                                baseRevisionId: article.currentRevisionId
                            }
                        }
                    );
                    context.mock.timers.enable({ apis: ["setTimeout"] });
                    let finished = false;
                    const completion = (async () => {
                        for await (const event of services.assistant.stream(request, new AbortController().signal))
                            assert.notEqual(event.type, "completed");
                    })().finally(
                        () => {
                            finished = true;
                        }
                    );
                    const failed = assert.rejects(completion, { code: APPLICATION_ERROR.ASSISTANT_REQUEST_TIMED_OUT });
                    await entered;
                    context.mock.timers.tick((minutes ?? 2) * 60_000 - 1);
                    assert.equal(finished, false);
                    context.mock.timers.tick(1);
                    await failed;
                    assert.equal(providerSignal?.aborted, true);
                    const stored = persistence.assistant.getRequest(request.requestId);
                    assert.equal(stored?.status, "failed");
                    assert.equal(stored?.errorCode, APPLICATION_ERROR.ASSISTANT_REQUEST_TIMED_OUT);
                    assert.equal(stored?.executions?.[0]?.status, "failed");
                    release();
                    await new Promise<void>((resolve) => setImmediate(resolve));
                    assert.deepEqual(persistence.editorialArtifacts.listEditorialArtifacts(article.id), []);
                    assert.equal(persistence.assistant.getRequest(request.requestId)?.executions?.[0]?.status, "failed");
                    assert.equal(services.articles.getArticle(article.id)?.currentRevisionId, article.currentRevisionId);
                    context.mock.timers.reset();
                }
            );
        }
    );
}


// Product scenario: editorial-workflows.standalone-editorial-request-timeout
test(
    "standalone Editorial deadline bounds slow continuous output and discards late completion",
    async (context) => {
        let releaseLateResult: () => void = () => undefined;
        let started: () => void = () => undefined;
        let providerSignal: AbortSignal | undefined;
        const lateResult = new Promise<void>(
            (resolve) => {
                releaseLateResult = resolve;
            }
        );
        const entered = new Promise<void>(
            (resolve) => {
                started = resolve;
            }
        );
        const engine: EditorialEngine = {
            async *stream(_request, signal) {
                providerSignal = signal;
                started();
                for (let index = 0; index < 3; index++) {
                    yield { type: EDITORIAL_ENGINE_EVENT.TEXT_DELTA, delta: "A slow update." };
                    if (index < 2)
                        await new Promise<void>((resolve) => setTimeout(resolve, 20_000));
                }

                await lateResult;
                yield { type: EDITORIAL_ENGINE_EVENT.COMPLETED, responseId: "late", text: "A completed Proposal." };
            },
            async *streamConversation() {
                yield* [];
            },
            async *streamAssistant() {
                yield* [];
            },
        };

        await withService(
            engine,
            async (baseUrl, persistence, services) => {
                persistence.settings.saveSetting("application-general", { assistantRequestTimeoutMinutes: 1 });
                const article = services.articles.createArticle({ title: "Draft", content: "Original Article text." });
                context.mock.timers.enable({ apis: ["setTimeout"] });
                const responsePromise = fetch(
                    `${baseUrl}/api/articles/${article.id}/editorial`,
                    {
                        method: HTTP_METHOD.POST,
                        headers: { "content-type": "application/json" },
                        body: JSON.stringify({ requestId: "standalone-editorial-deadline", operation: "flow_revision", authorContext: "Tighten the prose." }),
                    }
                );
                await entered;
                const response = await responsePromise;
                const responseBody = response.text();

                context.mock.timers.tick(20_000);
                await new Promise<void>((resolve) => setImmediate(resolve));
                context.mock.timers.tick(20_000);
                await new Promise<void>((resolve) => setImmediate(resolve));
                const independent = services.articles.createArticle({ title: "Independent save", content: "This save remains responsive." });
                assert.equal(independent.currentRevision.content, "This save remains responsive.");
                context.mock.timers.tick(20_000);

                const body = await responseBody;
                assert.equal(providerSignal?.aborted, true);
                assert.ok(body.includes(APPLICATION_ERROR.ASSISTANT_REQUEST_TIMED_OUT), body);
                assert.equal(body.includes('"type":"completed"'), false);
                releaseLateResult();
                await new Promise<void>((resolve) => setImmediate(resolve));

                assert.deepEqual(persistence.editorialArtifacts.listEditorialArtifacts(article.id), []);
                assert.equal(services.articles.getArticle(article.id)?.currentRevision.content, "Original Article text.");
                context.mock.timers.reset();
            }
        );
    }
);


// Product scenario: editorial-workflows.assistant-request-timeout
test(
    "Assistant returns completed Fact Check findings when later claims time out",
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
        const finding = { claim: "The RFC was published in 1999.", status: "supported" as const, rationale: "Primary source", uncertainty: "Low", sources: [] };
        const engine: EditorialEngine = {
            async *stream(_request, signal) {
                yield { type: "fact_check_progress", factCheck: { findings: [finding] } };
                started();
                await pending;
                signal.throwIfAborted();
                yield { type: "completed", responseId: "late", text: "", factCheck: { findings: [finding, finding] } };
            },
            async *streamConversation() {
                yield* [];
            },
            async *streamAssistant(request, signal) {
                const check = request.tools.find((tool) => tool.capability === "fact_check");
                assert.ok(check);
                await check.execute({}, signal);
                yield { type: "completed", responseId: "assistant", text: "Ready" };
            },
        };
        await withService(
            engine,
            async (_url, persistence, services) => {
                const article = services.articles.createArticle({ title: "Test", content: "The RFC was published in 1999." });
                const request = services.assistant.prepare(
                    {
                        kind: "new",
                        requestId: "partial-fact-check",
                        articleId: article.id,
                        authorMessage: "Fact check",
                        explicitSkillId: "fact_checking",
                        scope: {
                            kind: "article",
                            baseRevisionId: article.currentRevisionId
                        }
                    }
                );
                context.mock.timers.enable({ apis: ["setTimeout"] });
                const events: AssistantEvent[] = [];
                const completion = (async () => {
                    for await (const event of services.assistant.stream(request, new AbortController().signal))
                        events.push(event);
                })();
                await entered;
                context.mock.timers.tick(120_000);
                await completion;
                const completed = events.find((event) => event.type === "completed");
                assert.equal(completed?.responseKind, "findings_partial");
                assert.equal(completed?.result?.factCheck?.incomplete, true);
                assert.deepEqual(completed?.result?.factCheck?.findings.map(({ claim }) => claim), [finding.claim]);
                assert.equal(persistence.assistant.getRequest(request.requestId)?.status, "completed");
                assert.equal(persistence.assistant.getRequest(request.requestId)?.executions?.[0]?.status, "failed");
                assert.equal(persistence.factChecks.listFactChecks(article.id)[0]?.incomplete, true);
                assert.equal(services.articles.getArticle(article.id)?.currentRevisionId, article.currentRevisionId);
                release();
                await new Promise<void>((resolve) => setImmediate(resolve));
                assert.equal(persistence.factChecks.listFactChecks(article.id)[0]?.findings.length, 1);
                context.mock.timers.reset();
            }
        );
    }
);


test(
    "Assistant retains a finished Fact Check if its final reply times out",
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
        const finding = { claim: "The RFC was published in 1999.", status: "supported" as const, rationale: "Primary source", uncertainty: "Low", sources: [] };
        const engine: EditorialEngine = {
            async *stream() {
                yield { type: "completed", responseId: "checked", text: "", factCheck: { findings: [finding] } };
            },
            async *streamConversation() {
                yield* [];
            },
            async *streamAssistant(request, signal) {
                const check = request.tools.find((tool) => tool.capability === "fact_check");
                assert.ok(check);
                await check.execute({}, signal);
                started();
                await pending;
                signal.throwIfAborted();
                yield { type: "completed", responseId: "assistant", text: "Ready" };
            },
        };
        await withService(
            engine,
            async (_url, persistence, services) => {
                const article = services.articles.createArticle({ title: "Test", content: finding.claim });
                const request = services.assistant.prepare(
                    {
                        kind: "new",
                        requestId: "finished-fact-check",
                        articleId: article.id,
                        authorMessage: "Fact check",
                        explicitSkillId: "fact_checking",
                        scope: {
                            kind: "article",
                            baseRevisionId: article.currentRevisionId
                        }
                    }
                );
                context.mock.timers.enable({ apis: ["setTimeout"] });
                const events: AssistantEvent[] = [];
                const completion = (async () => {
                    for await (const event of services.assistant.stream(request, new AbortController().signal))
                        events.push(event);
                })();
                await entered;
                context.mock.timers.tick(120_000);
                await completion;
                const completed = events.find((event) => event.type === "completed");
                assert.equal(completed?.responseKind, "findings_prepared");
                assert.equal(completed?.result?.factCheck?.incomplete, undefined);
                assert.equal(persistence.factChecks.listFactChecks(article.id)[0]?.findings.length, 1);
                release();
                context.mock.timers.reset();
            }
        );
    }
);


test(
    "Assistant retains a finished Fact Check if its final reply fails",
    async () => {
        const finding = { claim: "The RFC was published in 1999.", status: "supported" as const, rationale: "Primary source", uncertainty: "Low", sources: [] };
        const engine: EditorialEngine = {
            async *stream() {
                yield { type: "completed", responseId: "checked", text: "", factCheck: { findings: [finding] } };
            },
            async *streamConversation() {
                yield* [];
            },
            async *streamAssistant(request, signal) {
                const check = request.tools.find((tool) => tool.capability === "fact_check");
                assert.ok(check);
                await check.execute({}, signal);
                throw new Error("provider failed");
            },
        };
        await withService(
            engine,
            async (_url, persistence, services) => {
                const article = services.articles.createArticle({ title: "Test", content: finding.claim });
                const request = services.assistant.prepare(
                    {
                        kind: "new",
                        requestId: "failed-final-reply",
                        articleId: article.id,
                        authorMessage: "Fact check",
                        explicitSkillId: "fact_checking",
                        scope: {
                            kind: "article",
                            baseRevisionId: article.currentRevisionId
                        }
                    }
                );
                const events: AssistantEvent[] = [];
                for await (const event of services.assistant.stream(request, new AbortController().signal))
                    events.push(event);

                assert.equal(events.find((event) => event.type === "completed")?.responseKind, "findings_prepared");
                assert.equal(persistence.factChecks.listFactChecks(article.id)[0]?.findings.length, 1);
            }
        );
    }
);
