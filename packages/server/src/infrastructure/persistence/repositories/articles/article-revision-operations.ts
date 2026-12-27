import { REVISION_PROVENANCE_KIND, type Article, type ArticleRevision, type SaveArticleRevisionInput } from "@skladno/shared";
import type { SqliteDatabase } from "../../database/database.js";
import { ArticleDraftConflictError } from "../../../../application/articles/errors/article-draft-conflict-error.js";
import { ArticleRevisionConflictError } from "../../../../application/articles/errors/article-revision-conflict-error.js";
import { throwArticleNotFound, throwRevisionNotFound } from "./article-repository-errors.js";
import { createId, getCurrentTimestamp } from "../repository-utils.js";
import { getArticleRevision, insertArticleRevision } from "./article-revision-queries.js";


export function saveArticleRevision(
    database: SqliteDatabase,
    articleId: string,
    input: SaveArticleRevisionInput,
    getArticle: (id: string) => Article | undefined,
    description?: string,
): ArticleRevision {
    const revisionId = createId();
    const timestamp = getCurrentTimestamp();
    database.exec("BEGIN IMMEDIATE;");
    try {
        const current = readDraftForRevision(articleId, input, getArticle);
        const provenance = {
            kind: REVISION_PROVENANCE_KIND.AUTHOR_DRAFT,
            baseRevisionId: input.baseRevisionId,
            ...(current.sourceRevisionId
                ? { sourceRevisionId: current.sourceRevisionId } : {})
        };
        database.prepare("INSERT INTO article_revisions (id, article_id, content, description, provenance_json, created_at) VALUES (?, ?, ?, ?, ?, ?)")
            .run(revisionId, articleId, input.content, description ?? null, JSON.stringify(provenance), timestamp);
        database.prepare("UPDATE articles SET current_revision_id = ?, updated_at = ? WHERE id = ?")
            .run(revisionId, timestamp, articleId);

        if (current.draft)
            database.prepare("DELETE FROM article_drafts WHERE article_id = ? AND version = ?")
                .run(articleId, current.draft.version);

        database.exec("COMMIT;");
    } catch (error) {
        database.exec("ROLLBACK;");
        throw error;
    }

    return getArticleRevision(database, articleId, revisionId)!;
}


function readDraftForRevision(articleId: string, input: SaveArticleRevisionInput, getArticle: (id: string) => Article | undefined): Article {
    const current = getArticle(articleId);
    if (!current)
        throwArticleNotFound();

    if (current.currentRevisionId !== input.baseRevisionId)
        throw new ArticleRevisionConflictError(current);

    if (current.draft?.version !== input.expectedDraftVersion)
        throw new ArticleDraftConflictError(current, current.draft);

    if (current.draft && current.draft.content !== input.content)
        throw new ArticleDraftConflictError(current, current.draft);

    return current;
}


export function restoreArticleRevision(database: SqliteDatabase, articleId: string, historicalRevisionId: string): ArticleRevision {
    const revisionId = createId();
    const timestamp = getCurrentTimestamp();
    database.exec("BEGIN IMMEDIATE;");
    try {
        const historical = getArticleRevision(database, articleId, historicalRevisionId);
        if (!historical)
            throwRevisionNotFound();

        insertArticleRevision(
            database,
            {
                revisionId,
                articleId,
                content: historical.content,
                provenance: { kind: REVISION_PROVENANCE_KIND.RESTORE, restoredFromRevisionId: historicalRevisionId },
                restoredFromRevisionId: historicalRevisionId,
                timestamp,
            }
        );
        database.exec("COMMIT;");
    } catch (error) {
        database.exec("ROLLBACK;");
        throw error;
    }

    return getArticleRevision(database, articleId, revisionId)!;
}

