import assert from "node:assert/strict";
import test from "node:test";
import { ArticleService } from "../../../../../src/application/articles/services/article-service.js";
import { withRepository } from "../repositories.test-utils.js";

// Product scenarios: editorial-workflows.article-alternatives

test(
    "alternatives validate input and generate without modifying Article or history",
    () => withRepository(
        async ({ articles, assistant }) => {
            const article = articles.createArticle({ title: "Original", content: "An original opening.\n\nBody." });
            const service = new ArticleService(
                articles,
                assistant,
                undefined,
                undefined,
                () => ({
                    generate: async () => "Unused",
                    alternatives: async (input) => {
                        assert.equal(input.title, "Original");
                        assert.equal(input.kind, "opening");
                        return ["One", "Two", "Three"];
                    },
                })
            );
            const input = { kind: "opening", baseRevisionId: article.currentRevisionId, content: article.currentRevision.content };
            assert.deepEqual(await service.generateAlternatives(article.id, input), ["One", "Two", "Three"]);
            assert.deepEqual(articles.getArticle(article.id), article);
            assert.equal(articles.listRevisions(article.id).length, 1);
            await assert.rejects(service.generateAlternatives(article.id, { ...input, kind: "other" }));
            await assert.rejects(service.generateAlternatives(article.id, { ...input, baseRevisionId: "stale" }));
            await assert.rejects(service.generateAlternatives(article.id, { ...input, content: "x".repeat(100001) }));
        }
    )
);


test(
    "cancelled alternative generation discards a provider's late result",
    () => withRepository(
        async ({ articles, assistant }) => {
            const article = articles.createArticle({ title: "Original", content: "Original writing." });
            const controller = new AbortController();
            const service = new ArticleService(
                articles,
                assistant,
                undefined,
                undefined,
                () => ({
                    generate: async () => "Unused",
                    alternatives: async () => {
                        controller.abort();
                        return ["Late result"];
                    },
                })
            );
            await assert.rejects(
                service.generateAlternatives(
                    article.id,
                    { kind: "title", content: article.currentRevision.content, baseRevisionId: article.currentRevisionId },
                    controller.signal
                )
            );
            assert.equal(articles.getArticle(article.id)?.title, "Original");
        }
    )
);
