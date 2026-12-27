import assert from "node:assert/strict";
import test from "node:test";
import { EDITORIAL_OPERATION, HTTP_METHOD } from "@skladno/shared";
import type { EditorialEngine as GenerationEngine } from "../../../../src/application/editorial/engine/ports/editorial-engine.js";
import type { AssistantAgent } from "../../../../src/application/assistant/agent/ports/assistant-agent.js";

type EditorialEngine = GenerationEngine & AssistantAgent;
import type { EditorialEngineEvent } from "../../../../src/application/editorial/engine/events/editorial-engine-event.js";
import { EDITORIAL_ENGINE_EVENT } from "../../../../src/application/editorial/engine/events/editorial-engine-events.js";
import { ModelExecutionError } from "../../../../src/application/model-execution/errors/model-execution-error.js";
import { MODEL_EXECUTION_ERROR } from "../../../../src/application/model-execution/errors/model-execution-errors.js";
import { FixtureEngine, createEmptyConversationStream, withService } from "../editorial-integration.test-utils.js";

// Product scenarios: editorial-workflows.assistant-stream-failure-safe
const invalidOutputEventPattern = /"type":"error","requestId":"request-invalid-output","code":"invalid_output"/;
const genericProviderErrorPattern = /"errorCode":"editorial_provider_failed"/;
const privateProviderOutputPattern = /private provider output sentinel/;


test(
    "editorial endpoint streams a typed proposal and saves context only after completion",
    async () => {
        const engine = new FixtureEngine(
            [
                { type: EDITORIAL_ENGINE_EVENT.TEXT_DELTA, delta: "A " },
                { type: EDITORIAL_ENGINE_EVENT.TOOL_STATUS, tool: "web_search", status: "started" },
                { type: EDITORIAL_ENGINE_EVENT.TEXT_DELTA, delta: "proposal" },
                { type: EDITORIAL_ENGINE_EVENT.COMPLETED, responseId: "local-1", continuationToken: "resp-1", text: "A proposal" },
            ]
        );

        await withService(
            engine,
            async (baseUrl, repositories) => {
                const article = repositories.articleService.createArticle({ title: "Draft", content: "Original article" });
                const response = await fetch(
                    `${baseUrl}/api/articles/${article.id}/editorial`,
                    {
                        method: HTTP_METHOD.POST,
                        headers: { "content-type": "application/json" },
                        body: JSON.stringify({ requestId: "request-1", operation: EDITORIAL_OPERATION.FLOW_REVISION, authorContext: "Keep the direct tone." }),
                    }
                );
                const body = await response.text();

                const typeTextDeltaPattern = /"type":"text_delta","delta":"A "/;
                assert.match(body, typeTextDeltaPattern);
                const typeCompletedResponseidPattern = /"type":"completed","responseId":"local-1","continuationToken":"resp-1","text":"A proposal"/;
                assert.match(body, typeCompletedResponseidPattern);
                assert.equal(repositories.editorialSessions.getEditorialSession(article.id)?.continuationToken, "resp-1");
                assert.equal(repositories.articles.getArticle(article.id)?.currentRevision.content, "Original article");
                assert.equal(engine.requests[0]?.article, "Original article");
                assert.equal(engine.requests[0]?.operation, EDITORIAL_OPERATION.FLOW_REVISION);
                assert.equal(engine.requests[0]?.authorContext, "Keep the direct tone.");
                assert.deepEqual(
                    JSON.parse(repositories.editorialArtifacts.listEditorialArtifacts(article.id)[0]!.content),
                    {
                        requestId: "request-1",
                        operation: EDITORIAL_OPERATION.FLOW_REVISION,
                        authorContext: "Keep the direct tone.",
                        responseId: "local-1",
                        proposal: "A proposal",
                    }
                );
            }
        );
    }
);


test(
    "failed or incomplete editorial streams leave the Article and session unchanged",
    async () => {
        const engine = new FixtureEngine([{ type: EDITORIAL_ENGINE_EVENT.TEXT_DELTA, delta: "Partial" }]);

        await withService(
            engine,
            async (baseUrl, repositories) => {
                const article = repositories.articleService.createArticle({ title: "Draft", content: "Original article" });
                const response = await fetch(
                    `${baseUrl}/api/articles/${article.id}/editorial`,
                    {
                        method: HTTP_METHOD.POST,
                        headers: { "content-type": "application/json" },
                        body: JSON.stringify({ requestId: "request-2", operation: EDITORIAL_OPERATION.FLOW_REVISION }),
                    }
                );
                const body = await response.text();

                const typeTextDeltaPattern = /"type":"text_delta"/;
                assert.match(body, typeTextDeltaPattern);
                const typeErrorRequestidPattern = /"type":"error","requestId":"request-2","code":"malformed_stream"/;
                assert.match(body, typeErrorRequestidPattern);
                assert.equal(repositories.editorialSessions.getEditorialSession(article.id), undefined);
                assert.deepEqual(repositories.editorialArtifacts.listEditorialArtifacts(article.id), []);
                assert.equal(repositories.articles.getArticle(article.id)?.currentRevision.content, "Original article");
            }
        );
    }
);


test(
    "an unavailable model capability is a configuration error before Article content is sent",
    async () => {
        await withService(
            undefined,
            async (baseUrl, repositories) => {
                const article = repositories.articleService.createArticle({ title: "Draft", content: "Private article content" });
                const response = await fetch(
                    `${baseUrl}/api/articles/${article.id}/editorial`,
                    {
                        method: HTTP_METHOD.POST,
                        headers: { "content-type": "application/json" },
                        body: JSON.stringify({ requestId: "unavailable-capability", operation: EDITORIAL_OPERATION.FACT_CHECK }),
                    }
                );

                const codeConfigurationErrorcodePattern = /"code":"configuration","errorCode":"editorial_configuration_missing","retryable":true/;
                assert.match(await response.text(), codeConfigurationErrorcodePattern);
                assert.deepEqual(repositories.editorialArtifacts.listEditorialArtifacts(article.id), []);
            }
        );
    }
);


test(
    "storage-disabled editorial requests clear hidden session continuation",
    async () => {
        const engine = new FixtureEngine(
            [
                { type: EDITORIAL_ENGINE_EVENT.COMPLETED, responseId: "resp-stateless", text: "A proposal" },
            ]
        );

        await withService(
            engine,
            async (baseUrl, repositories) => {
                const article = repositories.articleService.createArticle({ title: "Draft", content: "Original article" });
                repositories.editorialSessions.saveEditorialSession(
                    article.id,
                    {
                        continuationToken: "resp-old",
                        connectionId: "connection-1",
                        provider: "openai",
                        model: "gpt-5"
                    }
                );

                await fetch(
                    `${baseUrl}/api/articles/${article.id}/editorial`,
                    {
                        method: HTTP_METHOD.POST,
                        headers: { "content-type": "application/json" },
                        body: JSON.stringify({ requestId: "request-stateless", operation: EDITORIAL_OPERATION.FLOW_REVISION }),
                    }
                );

                assert.equal(engine.requests[0]?.previousResponseId, undefined);
                assert.equal(repositories.editorialSessions.getEditorialSession(article.id), undefined);
            },
            false
        );
    }
);


test(
    "editorial continuation stays within its Article",
    async () => {
        const engine = new FixtureEngine(
            [
                {
                    type: EDITORIAL_ENGINE_EVENT.COMPLETED,
                    responseId: "local-new",
                    continuationToken: "resp-new",
                    text: "A proposal"
                }
            ]
        );

        await withService(
            engine,
            async (baseUrl, repositories) => {
                const firstArticle = repositories.articleService.createArticle({ title: "First", content: "First Article" });
                const secondArticle = repositories.articleService.createArticle({ title: "Second", content: "Second Article" });
                repositories.editorialSessions.saveEditorialSession(
                    firstArticle.id,
                    {
                        continuationToken: "resp-first",
                        connectionId: "connection-1",
                        provider: "openai",
                        model: "gpt-5"
                    }
                );

                for (const [article, requestId] of [[firstArticle, "request-first"], [secondArticle, "request-second"]] as const) {
                    await fetch(
                        `${baseUrl}/api/articles/${article.id}/editorial`,
                        {
                            method: HTTP_METHOD.POST,
                            headers: { "content-type": "application/json" },
                            body: JSON.stringify({ requestId, operation: EDITORIAL_OPERATION.FLOW_REVISION }),
                        }
                    );
                }

                assert.equal(engine.requests[0]?.previousResponseId, "resp-first");
                assert.equal(engine.requests[1]?.previousResponseId, undefined);
            }
        );
    }
);


test(
    "expired provider session is cleared and can be retried as a fresh session",
    async () => {
        const engine: EditorialEngine = {
            async *stream(): AsyncIterable<EditorialEngineEvent> {
                throw new ModelExecutionError("session_expired", "The saved editorial session is no longer available. Retry to start a fresh session.");
            },
            streamConversation: createEmptyConversationStream,
        };

        await withService(
            engine,
            async (baseUrl, repositories) => {
                const article = repositories.articleService.createArticle({ title: "Draft", content: "Original article" });
                repositories.editorialSessions.saveEditorialSession(
                    article.id,
                    {
                        continuationToken: "resp-expired",
                        connectionId: "connection-1",
                        provider: "openai",
                        model: "gpt-5"
                    }
                );
                const response = await fetch(
                    `${baseUrl}/api/articles/${article.id}/editorial`,
                    {
                        method: HTTP_METHOD.POST,
                        headers: { "content-type": "application/json" },
                        body: JSON.stringify({ requestId: "request-expired", operation: EDITORIAL_OPERATION.FLOW_REVISION }),
                    }
                );

                const codeSessionExpiredPattern = /"code":"session_expired"/;
                assert.match(await response.text(), codeSessionExpiredPattern);
                assert.equal(repositories.editorialSessions.getEditorialSession(article.id), undefined);
            }
        );
    }
);


test(
    "provider errors are actionable and leave the article unchanged",
    async () => {
        const engine: EditorialEngine = {
            async *stream(): AsyncIterable<EditorialEngineEvent> {
                throw new ModelExecutionError(MODEL_EXECUTION_ERROR.NETWORK, "network");
            },
            streamConversation: createEmptyConversationStream,
        };

        await withService(
            engine,
            async (baseUrl, repositories) => {
                const article = repositories.articleService.createArticle({ title: "Draft", content: "Original article" });
                const response = await fetch(
                    `${baseUrl}/api/articles/${article.id}/editorial`,
                    {
                        method: HTTP_METHOD.POST,
                        headers: { "content-type": "application/json" },
                        body: JSON.stringify({ requestId: "request-provider-error", operation: EDITORIAL_OPERATION.FLOW_REVISION }),
                    }
                );
                const body = await response.text();

                const typeErrorRequestidPattern = /"type":"error","requestId":"request-provider-error","code":"network"/;
                assert.match(body, typeErrorRequestidPattern);
                const errorcodeEditorialProviderPattern = /"errorCode":"editorial_provider_failed"/;
                assert.match(body, errorcodeEditorialProviderPattern);
                assert.equal(repositories.editorialSessions.getEditorialSession(article.id), undefined);
                assert.deepEqual(repositories.editorialArtifacts.listEditorialArtifacts(article.id), []);
                assert.equal(repositories.articles.getArticle(article.id)?.currentRevision.content, "Original article");
            }
        );
    }
);


test(
    "invalid model output maps to a safe editorial event without persisting its details",
    async () => {
        const engine: EditorialEngine = {
            async *stream(): AsyncIterable<EditorialEngineEvent> {
                throw new ModelExecutionError(MODEL_EXECUTION_ERROR.INVALID_OUTPUT, "private provider output sentinel");
            },
            streamConversation: createEmptyConversationStream,
        };

        await withService(
            engine,
            async (baseUrl, repositories) => {
                const article = repositories.articleService.createArticle({ title: "Draft", content: "Original article" });
                const response = await fetch(
                    `${baseUrl}/api/articles/${article.id}/editorial`,
                    {
                        method: HTTP_METHOD.POST,
                        headers: { "content-type": "application/json" },
                        body: JSON.stringify({ requestId: "request-invalid-output", operation: EDITORIAL_OPERATION.FLOW_REVISION }),
                    }
                );
                const body = await response.text();

                assert.match(body, invalidOutputEventPattern);
                assert.match(body, genericProviderErrorPattern);
                assert.doesNotMatch(body, privateProviderOutputPattern);
                assert.deepEqual(repositories.editorialArtifacts.listEditorialArtifacts(article.id), []);
                assert.equal(repositories.articles.getArticle(article.id)?.currentRevision.content, "Original article");
            }
        );
    }
);


test(
    "cancelling an editorial stream does not change the article or session",
    async () => {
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
                const article = repositories.articleService.createArticle({ title: "Draft", content: "Original article" });
                const controller = new AbortController();
                const response = await fetch(
                    `${baseUrl}/api/articles/${article.id}/editorial`,
                    {
                        method: HTTP_METHOD.POST,
                        headers: { "content-type": "application/json" },
                        body: JSON.stringify({ requestId: "request-3", operation: EDITORIAL_OPERATION.FLOW_REVISION }),
                        signal: controller.signal,
                    }
                );

                const reader = response.body!.getReader();
                await reader.read();
                controller.abort();

                await new Promise((resolve) => setTimeout(resolve, 10));
                assert.equal(repositories.editorialSessions.getEditorialSession(article.id), undefined);
                assert.deepEqual(repositories.editorialArtifacts.listEditorialArtifacts(article.id), []);
                assert.equal(repositories.articles.getArticle(article.id)?.currentRevision.content, "Original article");
            }
        );
    }
);
