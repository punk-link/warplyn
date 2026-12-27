import assert from "node:assert/strict";
import test from "node:test";
import { openDatabase } from "../../../../src/infrastructure/persistence/database/database.js";
import { createTestPersistence } from "../../../../test-support/create-test-persistence.js";
import { ArticleRevisionConflictError } from "../../../../src/application/articles/errors/article-revision-conflict-error.js";
import { ArticleService } from "../../../../src/application/articles/services/article-service.js";


test(
    "a failed Revision save stops title generation and preserves conflict identity",
    async (context) => {
        const database = openDatabase(":memory:");
        context.after(() => database.close());
        const stores = createTestPersistence(database);
        const article = stores.articleService.createArticle({ title: "", content: "Original" });
        const conflict = new ArticleRevisionConflictError(article);
        stores.articles.saveRevision = () => {
            throw conflict;
        };
        let titleCalls = 0;
        const service = new ArticleService(
            stores.articles,
            stores.assistant,
            undefined,
            undefined,
            () => ({
                generate: async () => {
                    titleCalls++;
                    return "Generated title";
                }
            })
        );
        await assert.rejects(
            service.saveRevisionWithDescription(
                article.id,
                { baseRevisionId: article.currentRevisionId, content: "Changed" },
                new AbortController().signal
            ),
            (actual) => actual === conflict
        );
        assert.equal(titleCalls, 0);
        assert.equal(stores.articles.getArticle(article.id)?.currentRevision.content, "Original");
    }
);
