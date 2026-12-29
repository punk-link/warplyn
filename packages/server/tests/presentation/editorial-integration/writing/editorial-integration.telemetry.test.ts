import assert from "node:assert/strict";
import { EventEmitter, once } from "node:events";
import test from "node:test";
import { EDITORIAL_OPERATION, HTTP_METHOD, restoreRevisionPath, type TelemetryEvent } from "@skladno/shared";
import type { EditorialEngine as GenerationEngine } from "../../../../src/application/editorial/engine/ports/editorial-engine.js";
import type { AssistantAgent } from "../../../../src/application/assistant/agent/ports/assistant-agent.js";

type EditorialEngine = GenerationEngine & AssistantAgent;
import type { EditorialEngineEvent } from "../../../../src/application/editorial/engine/events/editorial-engine-event.js";
import { EDITORIAL_ENGINE_EVENT } from "../../../../src/application/editorial/engine/events/editorial-engine-events.js";
import { FixtureEngine, createEmptyConversationStream, withService } from "../editorial-integration.test-utils.js";

// Product scenarios: settings.telemetry-consent
test(
    "server records one private-content-free terminal event for each explicit AI operation",
    async () => {
        const events: TelemetryEvent[] = [];
        const telemetry = { beginCapture: () => (event: TelemetryEvent) => events.push(event) };
        const engine = new FixtureEngine([{ type: EDITORIAL_ENGINE_EVENT.COMPLETED, responseId: "response", text: "Private generated output" }]);

        await withService(
            engine,
            async (baseUrl, repositories) => {
                const article = repositories.articleService.createArticle({ title: "Private title", content: "Private Article content" });
                await fetch(
                    `${baseUrl}/api/articles/${article.id}/editorial`,
                    {
                        method: HTTP_METHOD.POST,
                        headers: { "content-type": "application/json" },
                        body: JSON.stringify({ requestId: "editorial-request", operation: EDITORIAL_OPERATION.FLOW_REVISION, authorContext: "Private prompt" }),
                    }
                );
                await fetch(
                    `${baseUrl}/api/articles/${article.id}/assistant/requests`,
                    {
                        method: HTTP_METHOD.POST,
                        headers: { "content-type": "application/json" },
                        body: JSON.stringify(
                            {
                                requestId: "assistant-request",
                                authorMessage: "Private prompt",
                                explicitSkillId: "flow_and_clarity",
                                scope: {
                                    kind: "article",
                                    baseRevisionId: article.currentRevisionId
                                }
                            }
                        ),

                    }
                );
            },
            true,
            undefined,
            telemetry
        );

        assert.deepEqual(
            events.map(
                (event) => ({
                    kind: event.kind,
                    operation: event.kind === "ai_operation_finished" ? event.operation : undefined,
                    outcome: event.kind === "ai_operation_finished" ? event.outcome : undefined
                })
            ),
            [
                { kind: "ai_operation_finished", operation: "flow_revision", outcome: "completed" },
                { kind: "model_used", operation: undefined, outcome: undefined },
                { kind: "ai_operation_finished", operation: "assistant", outcome: "completed" },
                { kind: "model_used", operation: undefined, outcome: undefined },
            ]
        );
        const privateTitleArticlePattern = /Private (title|Article content|prompt|generated output)/;
        assert.deepEqual(
            events.filter((event) => event.kind === "model_used"),
            [
                { kind: "model_used", operation: "text_generation", provider: "openai", model: "gpt-5" },
                { kind: "model_used", operation: "assistant", provider: "openai", model: "gpt-5" },
            ]
        );
        assert.doesNotMatch(JSON.stringify(events), privateTitleArticlePattern);
    }
);


test(
    "a failed direct Editorial operation records one safe failure",
    async () => {
        const events: TelemetryEvent[] = [];
        const telemetry = { beginCapture: () => (event: TelemetryEvent) => events.push(event) };
        const engine = new FixtureEngine([]);

        await withService(
            engine,
            async (baseUrl, repositories) => {
                const article = repositories.articleService.createArticle({ title: "Draft", content: "Private Article content" });
                await fetch(
                    `${baseUrl}/api/articles/${article.id}/editorial`,
                    {
                        method: HTTP_METHOD.POST,
                        headers: { "content-type": "application/json" },
                        body: JSON.stringify({ requestId: "failed-editorial-request", operation: EDITORIAL_OPERATION.FLOW_REVISION }),
                    }
                );
            },
            true,
            undefined,
            telemetry
        );

        assert.equal(events.length, 1);
        const [event] = events;
        assert.ok(event?.kind === "ai_operation_finished");
        assert.deepEqual(
            { kind: event.kind, operation: event.operation, outcome: event.outcome, failure: event.failure },
            { kind: "ai_operation_finished", operation: "flow_revision", outcome: "failed", failure: "incomplete_stream" }
        );
        assert.equal(typeof event.elapsedMs, "number");
    }
);


test(
    "Editorial preparation failure correlates its stage and terminal event",
    async () => {
        const events: TelemetryEvent[] = [];
        const telemetry = { beginCapture: () => (event: TelemetryEvent) => events.push(event) };
        await withService(
            undefined,
            async (baseUrl, repositories) => {
                const article = repositories.articleService.createArticle({ title: "Draft", content: "Private Article content" });
                await fetch(
                    `${baseUrl}/api/articles/${article.id}/editorial`,
                    {
                        method: HTTP_METHOD.POST,
                        headers: { "content-type": "application/json" },
                        body: JSON.stringify({ requestId: "private-request", operation: EDITORIAL_OPERATION.FLOW_REVISION }),
                    }
                );
            },
            true,
            undefined,
            telemetry
        );
        const stage = events.find((event) => event.kind === "ai_stage_finished");
        const terminal = events.find((event) => event.kind === "ai_operation_finished");
        assert.ok(stage?.kind === "ai_stage_finished" && terminal?.kind === "ai_operation_finished");
        assert.equal(stage.stage, "request_preparation");
        assert.ok(stage.operationId);
        assert.equal(stage.operationId, terminal.operationId);
    }
);


test(
    "Assistant preparation failure preserves HTTP errors and emits one correlated private-content-free failure",
    async () => {
        const events: TelemetryEvent[] = [];
        const telemetry = { beginCapture: () => (event: TelemetryEvent) => events.push(event) };
        await withService(
            undefined,
            async (baseUrl, persistence) => {
                const article = persistence.articleService.createArticle({ title: "Private title", content: "Private Article content" });
                const before = persistence.articles.getArticle(article.id);
                const response = await fetch(
                    `${baseUrl}/api/articles/${article.id}/assistant/requests`,
                    {
                        method: HTTP_METHOD.POST,
                        headers: { "content-type": "application/json" },
                        body: JSON.stringify(
                            {
                                requestId: "private-request",
                                authorMessage: "Private prompt",
                                scope: { kind: "article", baseRevisionId: "stale" }
                            }
                        ),
                    }
                );
                assert.equal(response.status, 409);
                const revisionConflictPattern = /revision_conflict/;
                assert.match(await response.text(), revisionConflictPattern);
                assert.equal(persistence.assistant.getRequest("private-request"), undefined);
                assert.deepEqual(persistence.articles.getArticle(article.id), before);
            },
            true,
            undefined,
            telemetry
        );
        assert.equal(events.length, 2);
        const [stage, terminal] = events;
        assert.ok(stage.kind === "ai_stage_finished" && terminal.kind === "ai_operation_finished");
        assert.equal(stage.stage, "request_preparation");
        assert.equal(stage.outcome, "failed");
        assert.equal(terminal.operation, "assistant");
        assert.equal(terminal.assistant?.outcome, "validation_failure");
        assert.equal(terminal.assistant?.stepCount, 0);
        assert.equal(terminal.outcome, "failed");
        assert.equal(stage.operationId, terminal.operationId);
        const privatePreparationContextPattern = /Private|private-request|stale/;
        assert.doesNotMatch(JSON.stringify(events), privatePreparationContextPattern);
    }
);


test(
    "an Assistant failure records its safe category",
    async () => {
        const events: TelemetryEvent[] = [];
        const telemetry = { beginCapture: () => (event: TelemetryEvent) => events.push(event) };
        await withService(
            new FixtureEngine([]),
            async (baseUrl, repositories) => {
                const article = repositories.articleService.createArticle({ title: "Draft", content: "Private content" });
                await fetch(
                    `${baseUrl}/api/articles/${article.id}/assistant/requests`,
                    {
                        method: HTTP_METHOD.POST,
                        headers: { "content-type": "application/json" },
                        body: JSON.stringify(
                            {
                                requestId: "failed-request",
                                authorMessage: "Private prompt",
                                explicitSkillId: "flow_and_clarity",
                                scope: { kind: "article", baseRevisionId: article.currentRevisionId }
                            }
                        ),
                    }
                );
            },
            true,
            undefined,
            telemetry
        );
        assert.equal(events.length, 1);
        const [event] = events;
        assert.ok(event?.kind === "ai_operation_finished");
        assert.equal(event.operation, "assistant");
        assert.equal(event.outcome, "failed");
        assert.equal(event.failure, "incomplete_stream");
        const privateFailedRequestPattern = /Private|failed-request/;
        assert.doesNotMatch(JSON.stringify(event), privateFailedRequestPattern);
    }
);


test(
    "a cancelled direct Editorial operation records one cancellation",
    async () => {
        const events: TelemetryEvent[] = [];
        const captured = new EventEmitter();
        const telemetry = {
            beginCapture: () => (event: TelemetryEvent) => {
                events.push(event);
                captured.emit("terminal");
            }
        };
        const engine: EditorialEngine = {
            async *stream(_request, signal): AsyncIterable<EditorialEngineEvent> {
                yield { type: EDITORIAL_ENGINE_EVENT.TEXT_DELTA, delta: "Partial" };
                await new Promise<void>((resolve) => signal.addEventListener("abort", () => resolve(), { once: true }));
            },
            streamConversation: createEmptyConversationStream,
        };

        await withService(
            engine,
            async (baseUrl, repositories) => {
                const article = repositories.articleService.createArticle({ title: "Draft", content: "Private Article content" });
                const controller = new AbortController();
                const response = await fetch(
                    `${baseUrl}/api/articles/${article.id}/editorial`,
                    {
                        method: HTTP_METHOD.POST,
                        headers: { "content-type": "application/json" },
                        body: JSON.stringify({ requestId: "cancelled-editorial-request", operation: EDITORIAL_OPERATION.FLOW_REVISION }),
                        signal: controller.signal,
                    }
                );
                await response.body!.getReader().read();
                const terminal = once(captured, "terminal", { signal: AbortSignal.timeout(5000) });
                controller.abort();
                await terminal;
            },
            true,
            undefined,
            telemetry
        );

        assert.equal(events.length, 1);
        const [event] = events;
        assert.ok(event?.kind === "ai_operation_finished");
        assert.deepEqual(
            {
                kind: event.kind,
                operation: event.operation,
                outcome: event.outcome,
                failure: event.failure
            },
            {
                kind: "ai_operation_finished",
                operation: "flow_revision",
                outcome: "cancelled",
                failure: "cancelled"
            }
        );
        assert.equal(typeof event.elapsedMs, "number");
    }
);


test(
    "Article revision recovery records only its terminal outcome",
    async () => {
        const events: TelemetryEvent[] = [];
        const telemetry = { beginCapture: () => (event: TelemetryEvent) => events.push(event) };

        await withService(
            undefined,
            async (baseUrl, repositories) => {
                const article = repositories.articleService.createArticle({ title: "Private title", content: "Private first Revision" });
                repositories.articles.appendArticleRevision(article.id, "Private second Revision", { kind: "manual" });
                const other = repositories.articleService.createArticle({ title: "Other", content: "Private other Revision" });

                const restored = await fetch(`${baseUrl}${restoreRevisionPath(article.id, article.currentRevisionId)}`, { method: HTTP_METHOD.POST });
                assert.equal(restored.status, 201);
                await fetch(`${baseUrl}${restoreRevisionPath(article.id, other.currentRevisionId)}`, { method: HTTP_METHOD.POST });
            },
            true,
            undefined,
            telemetry
        );

        assert.deepEqual(
            events,
            [
                { kind: "recovery_finished", recovery: "revision", outcome: "completed" },
                { kind: "recovery_finished", recovery: "revision", outcome: "failed", failure: "unknown" },
            ]
        );
        const privateTitleFirstPattern = /Private (title|first Revision|second Revision|other Revision)/;
        assert.doesNotMatch(JSON.stringify(events), privateTitleFirstPattern);
    }
);
