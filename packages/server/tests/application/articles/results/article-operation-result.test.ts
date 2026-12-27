import assert from "node:assert/strict";
import test from "node:test";
import type { Article, ArticleDraft } from "@skladno/shared";
import { ArticleDraftConflictError } from "../../../../src/application/articles/errors/article-draft-conflict-error.js";
import { ArticleRevisionConflictError } from "../../../../src/application/articles/errors/article-revision-conflict-error.js";
import { runArticleOperation, unwrapArticleOperation } from "../../../../src/application/articles/results/article-operation-result.js";


function createArticle(): Article {
    return {
        id: "article",
        title: "Article",
        createdAt: "now",
        updatedAt: "now",
        currentRevisionId: "revision",
        currentRevision: { id: "revision", articleId: "article", content: "Recoverable text", createdAt: "now", provenance: {} },
    };
}


test(
    "Draft conflict propagation preserves Article and mutable recovery payload identity",
    () => {
        const article = createArticle();
        const draft: ArticleDraft = { articleId: article.id, baseRevisionId: article.currentRevisionId, content: "Draft text", version: 1, updatedAt: "now" };
        const conflict = new ArticleDraftConflictError(article, draft);
        const result = runArticleOperation(
            () => {
                throw conflict;
            }
        );
        assert.ok(!result.ok);
        assert.equal(result.error, conflict);
        assert.equal(result.error.article, article);
        assert.ok(result.error instanceof ArticleDraftConflictError);
        assert.equal(result.error.draft, draft);
        assert.throws(() => unwrapArticleOperation(result), (actual) => actual === conflict);
    }
);


test(
    "Revision conflict propagation preserves Article recovery payload identity",
    () => {
        const article = createArticle();
        const conflict = new ArticleRevisionConflictError(article);
        const result = runArticleOperation(
            () => {
                throw conflict;
            }
        );
        assert.ok(!result.ok);
        assert.equal(result.error, conflict);
        assert.equal(result.error.article, article);
        assert.throws(() => unwrapArticleOperation(result), (actual) => actual === conflict);
    }
);


test(
    "unexpected operation faults escape without conversion to a recovery conflict",
    () => {
        const unexpected = new Error("storage fault");
        assert.throws(
            () => runArticleOperation(
                () => {
                    throw unexpected;
                }
            ),
            (actual) => actual === unexpected
        );
    }
);
