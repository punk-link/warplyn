import assert from "node:assert/strict";
import test from "node:test";
import { EDITORIAL_OPERATION } from "@skladno/shared";
import { FixtureEngine, withService } from "../editorial-integration.test-utils.js";
import type { EditorialEngineEvent } from "../../../../src/application/editorial/engine/events/editorial-engine-event.js";
import { ModelExecutionError } from "../../../../src/application/model-execution/errors/model-execution-error.js";
import { MODEL_EXECUTION_ERROR } from "../../../../src/application/model-execution/errors/model-execution-errors.js";

// Product scenarios: editorial-workflows.assistant-stream-failure-safe


for (const failure of ["artifact", "continuation"] as const) {
    test(
        `persistence failure at ${failure} preserves artifact and continuation ordering`,
        async () => {
            const engine = new FixtureEngine([{ type: "completed", responseId: "local", continuationToken: "next", text: "A proposal" }]);
            await withService(
                engine,
                async (baseUrl, stores) => {
                    const article = stores.articleService.createArticle({ title: "Draft", content: "Original" });
                    const scope = { connectionId: "connection-1", provider: "openai" as const, model: "gpt-5" };
                    stores.editorialSessions.saveEditorialSession(article.id, { ...scope, continuationToken: "old" });
                    const fail = () => {
                        throw new Error("synthetic persistence failure");
                    };
                    if (failure === "artifact")
                        stores.editorialArtifacts.createEditorialArtifact = fail;
                    else
                        stores.editorialSessions.saveEditorialSession = fail;

                    const response = await fetch(
                        `${baseUrl}/api/articles/${article.id}/editorial`,
                        {
                            method: "POST",
                            headers: { "content-type": "application/json" },
                            body: JSON.stringify({ requestId: failure, operation: EDITORIAL_OPERATION.FLOW_REVISION }),
                        }
                    );
                    const body = await response.text();
                    const expectedType = failure === "artifact" ? "error" : "completed";
                    assert.ok(body.includes(`"type":"${expectedType}"`));
                    assert.equal(stores.editorialArtifacts.listEditorialArtifacts(article.id).length, failure === "artifact" ? 0 : 1);
                    assert.equal(stores.editorialSessions.getEditorialSession(article.id)?.continuationToken, "old");
                }
            );
        }
    );
}


for (const stage of ["before-output", "after-output", "after-completion", "success"] as const) {
    test(
        `Editorial persistence interruption: ${stage}`,
        async () => {
            class InterruptedEngine extends FixtureEngine {
                override async *stream(): AsyncIterable<EditorialEngineEvent> {
                    if (stage === "before-output")
                        throw new Error("synthetic interruption");

                    yield { type: "text_delta", delta: "Partial" };
                    if (stage === "after-output")
                        throw new Error("synthetic interruption");

                    yield { type: "completed", responseId: "local", continuationToken: "next", text: "A complete proposal" };
                    if (stage === "after-completion")
                        throw new Error("synthetic interruption");
                }
            }


            await withService(
                new InterruptedEngine([]),
                async (baseUrl, stores) => {
                    const article = stores.articleService.createArticle({ title: "Draft", content: "Original" });
                    const response = await fetch(
                        `${baseUrl}/api/articles/${article.id}/editorial`,
                        {
                            method: "POST",
                            headers: { "content-type": "application/json" },
                            body: JSON.stringify({ requestId: stage, operation: EDITORIAL_OPERATION.FLOW_REVISION }),
                        }
                    );
                    const body = await response.text();
                    assert.equal(stores.editorialArtifacts.listEditorialArtifacts(article.id).length, stage === "success" ? 1 : 0);
                    const typeCompletedPattern = /"type":"completed"/;
                    const typeErrorPattern = /"type":"error"/;
                    if (stage === "success")
                        assert.match(body, typeCompletedPattern);
                    else
                        assert.match(body, typeErrorPattern);

                    assert.equal(stores.editorialSessions.getEditorialSession(article.id)?.continuationToken, stage === "success" ? "next" : undefined);
                    assert.equal(stores.articles.getArticle(article.id)?.currentRevision.content, "Original");
                }
            );
        }
    );
}


for (const replaced of [false, true]) {
    test(
        `expired continuation preserves concurrent replacement: ${replaced}`,
        async () => {
            let replace = () => undefined;
            let calls = 0;


            class ExpiredEngine extends FixtureEngine {
                override async *stream(): AsyncIterable<EditorialEngineEvent> {
                    calls++;
                    replace();
                    throw new ModelExecutionError(MODEL_EXECUTION_ERROR.SESSION_EXPIRED, "expired");
                }
            }


            await withService(
                new ExpiredEngine([]),
                async (baseUrl, stores) => {
                    const article = stores.articleService.createArticle({ title: "Draft", content: "Original" });
                    const scope = { connectionId: "connection-1", provider: "openai" as const, model: "gpt-5" };
                    stores.editorialSessions.saveEditorialSession(article.id, { ...scope, continuationToken: "old" });
                    replace = () => {
                        if (replaced)
                            stores.editorialSessions.saveEditorialSession(article.id, { ...scope, continuationToken: "replacement" });

                        return undefined;
                    };
                    const response = await fetch(
                        `${baseUrl}/api/articles/${article.id}/editorial`,
                        {
                            method: "POST",
                            headers: { "content-type": "application/json" },
                            body: JSON.stringify({ requestId: "expired", operation: EDITORIAL_OPERATION.FLOW_REVISION }),
                        }
                    );
                    const expiredSessionPattern = /"code":"session_expired"/;
                    assert.match(await response.text(), expiredSessionPattern);
                    assert.equal(calls, 1);
                    assert.equal(stores.editorialSessions.getEditorialSession(article.id)?.continuationToken, replaced ? "replacement" : undefined);
                    assert.equal(stores.editorialArtifacts.listEditorialArtifacts(article.id).length, 0);
                }
            );
        }
    );
}
