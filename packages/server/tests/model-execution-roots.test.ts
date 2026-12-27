import assert from "node:assert/strict";
import { once } from "node:events";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { articlesPath } from "@skladno/shared";
import { createLocalApplication } from "../src/local-application.js";
import { createLocalService } from "../src/presentation/server.js";


test(
    "local and HTTP composition produce equivalent model options and alternatives offline",
    async (context) => {
        const root = mkdtempSync(join(tmpdir(), "warplyn-model-roots-"));
        const config = {
            host: "127.0.0.1",
            port: 0,
            webOrigin: "http://localhost:5173",
            databasePath: join(root, "test.sqlite"),
            aiModel: "gpt-test",
            aiApiKey: "synthetic-key",
            aiSessionContinuationEnabled: false
        };
        const requests: unknown[] = [];
        const httpFetch = globalThis.fetch;
        context.mock.method(
            globalThis,
            "fetch",
            async (_url: unknown, init?: RequestInit) => {
                requests.push(JSON.parse(String(init?.body)));
                return Response.json(
                    {
                        id: "synthetic-response",
                        created_at: 1,
                        model: "gpt-test",
                        status: "completed",
                        output: [
                            {
                                id: "synthetic-message",
                                type: "message",
                                role: "assistant",
                                status: "completed",
                                content: [{ type: "output_text", text: JSON.stringify({ suggestions: ["First", "Second", "Third"] }), annotations: [] }]
                            }
                        ],
                        usage: { input_tokens: 3, output_tokens: 2, total_tokens: 5 }
                    }
                );
            }
        );
        const application = createLocalApplication(config);
        const service = createLocalService(config, application.editorial, application.services);
        context.after(
            async () => {
                await new Promise<void>((done) => service.close(() => done()));
                application.database.close();
                rmSync(root, { recursive: true, force: true });
            }
        );
        const article = application.services.articles.createArticle({ title: "Synthetic title", content: "Synthetic writing." });
        const input = { kind: "title", content: "Synthetic writing.", baseRevisionId: article.currentRevisionId };
        const local = await application.services.articles.generateAlternatives(article.id, input);
        service.listen(0, config.host);
        await once(service, "listening");
        const address = service.address();
        assert.ok(address && typeof address !== "string");
        const response = await httpFetch(
            `http://127.0.0.1:${address.port}${articlesPath}/${article.id}/alternatives`,
            {
                method: "POST",
                headers: { "content-type": "application/json" },
                body: JSON.stringify(input),
            }
        );
        assert.equal(response.status, 200);
        assert.deepEqual(await response.json(), local);
        assert.deepEqual(local, ["First", "Second", "Third"]);
        assert.equal(requests.length, 2);
        assert.deepEqual(requests[0], requests[1]);
        assert.equal((requests[0] as { store: boolean }).store, false);
    }
);
