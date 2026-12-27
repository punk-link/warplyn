import type { AcceptProposalInput, Article, ArticleRevision } from "@skladno/shared";

import type { SqliteDatabase } from "../../database/database.js";
import { ArticleRevisionConflictError } from "../../../../application/articles/errors/article-revision-conflict-error.js";
import { throwArticleNotFound } from "./article-repository-errors.js";
import { insertArticleRevision } from "./article-revision-queries.js";
import { acceptTranslationRefresh } from "./translation-refresh-acceptance.js";
import { createId, getCurrentTimestamp } from "../repository-utils.js";
import { resolveAcceptedCorrections } from "./accepted-corrections-resolution.js";
import { validateProposalAcceptance } from "./proposal-acceptance-validation.js";


export function acceptArticleProposal(
    database: SqliteDatabase,
    articleId: string,
    input: AcceptProposalInput,
    description: string | undefined,
    getArticle: (id: string) => Article | undefined,
    getRevision: (id: string, revisionId: string) => ArticleRevision | undefined,
): ArticleRevision {
    const revisionId = createId();
    const timestamp = getCurrentTimestamp();
    database.exec("BEGIN IMMEDIATE;");
    try {
        const current = getArticle(articleId);
        if (!current)
            throwArticleNotFound();

        if (current.currentRevisionId !== input.baseRevisionId)
            throw new ArticleRevisionConflictError(current);

        const provenance = acceptTranslationRefresh(database, current, input, getArticle);
        validateProposalAcceptance(database, articleId, input, current.currentRevision.content);
        insertArticleRevision(
            database,
            {
                revisionId,
                articleId,
                content: input.content,
                description,
                provenance,
                timestamp,
            }
        );
        resolveAcceptedCorrections(database, articleId, input, current.currentRevision.content, timestamp);
        database.exec("COMMIT;");
    } catch (error) {
        database.exec("ROLLBACK;");
        throw error;
    }

    return getRevision(articleId, revisionId)!;
}
