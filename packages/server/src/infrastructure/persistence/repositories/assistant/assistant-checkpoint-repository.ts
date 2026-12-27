import {
    REVISION_PROVENANCE_KIND, type AssistantCheckpointDraftMode, type AssistantCheckpointPreview,
    type AssistantMessage, type RestoreAssistantCheckpointResult,
} from "@skladno/shared";

import type { SqliteDatabase } from "../../database/database.js";
import { createId, getCurrentTimestamp, type Row } from "../repository-utils.js";
import { articleSelect, mapArticleFromRow } from "../articles/article-record-mappers.js";
import { insertArticleRevision } from "../articles/article-revision-queries.js";
import { AssistantCheckpointError } from "../../../../application/assistant/errors/assistant-checkpoint-error.js";
import { createCheckpointPreview, getCheckpointAnchor, getCheckpointTail } from "./assistant-checkpoint-queries.js";


export class AssistantCheckpointRepository {
    constructor(
        private readonly database: SqliteDatabase,
        private readonly listMessages: (articleId: string) => AssistantMessage[],
    ) { }


    preview(articleId: string, messageId: string): AssistantCheckpointPreview {
        const anchor = getCheckpointAnchor(this.database, articleId, messageId);
        if (!anchor)
            throw new AssistantCheckpointError("invalid");

        const tail = getCheckpointTail(this.database, articleId, anchor);

        return createCheckpointPreview(this.database, messageId, anchor, tail);
    }


    restore(articleId: string, messageId: string, tailToken: string, draftMode?: AssistantCheckpointDraftMode): RestoreAssistantCheckpointResult {
        this.database.exec("BEGIN IMMEDIATE;");
        try {
            const state = prepareCheckpointRestore(this.database, articleId, messageId, tailToken, draftMode);
            removeCheckpointTail(this.database, articleId, messageId, state.anchor, state.tail);
            appendRestoredRevision(this.database, articleId, state.revisionId, state.restoreTimestamp);

            const restoredArticle = mapArticleFromRow(this.database.prepare(`${articleSelect} WHERE a.id = ?`).get(articleId) as Row);
            const messages = this.listMessages(articleId);
            this.database.exec("COMMIT;");

            return { messages, article: restoredArticle, composer: state.preview.composer };
        } catch (error) {
            this.database.exec("ROLLBACK;");
            throw error;
        }
    }
}


function prepareCheckpointRestore(database: SqliteDatabase, articleId: string, messageId: string, tailToken: string, draftMode?: AssistantCheckpointDraftMode) {
    const anchor = getCheckpointAnchor(database, articleId, messageId);
    if (!anchor)
        throw new AssistantCheckpointError("invalid");

    const tail = getCheckpointTail(database, articleId, anchor);
    const preview = createCheckpointPreview(database, messageId, anchor, tail);
    if (preview.tailToken !== tailToken)
        throw new AssistantCheckpointError("conflict");

    const articleRow = database.prepare(`${articleSelect} WHERE a.id = ?`).get(articleId) as Row | undefined;
    if (!articleRow)
        throw new AssistantCheckpointError("invalid");

    const article = mapArticleFromRow(articleRow);
    const revisionId = anchor.base_revision_id === null ? undefined : String(anchor.base_revision_id);
    const restoreTimestamp = prepareCheckpointDraftRestore(database, articleId, article.draft, revisionId, draftMode);

    return { anchor, tail, preview, revisionId, restoreTimestamp };
}


function prepareCheckpointDraftRestore(
    database: SqliteDatabase,
    articleId: string,
    draft: ReturnType<typeof mapArticleFromRow>["draft"],
    revisionId: string | undefined,
    draftMode?: AssistantCheckpointDraftMode,
): string {
    if (revisionId && !database.prepare("SELECT 1 FROM article_revisions WHERE id = ? AND article_id = ?").get(revisionId, articleId))
        throw new AssistantCheckpointError("invalid");

    let timestamp = getCurrentTimestamp();
    if (!revisionId || !draft)
        return timestamp;

    if (draftMode !== "preserve" && draftMode !== "discard")
        throw new AssistantCheckpointError("conflict");

    if (draftMode === "preserve") {
        const preservedTimestamp = getCurrentTimestamp();
        insertArticleRevision(
            database,
            {
                revisionId: createId(),
                articleId,
                content: draft.content,
                provenance: { kind: REVISION_PROVENANCE_KIND.AUTHOR_DRAFT, baseRevisionId: draft.baseRevisionId },
                timestamp: preservedTimestamp,
            }
        );
        timestamp = new Date(Date.parse(preservedTimestamp) + 1).toISOString();
    }

    database.prepare("DELETE FROM article_drafts WHERE article_id = ?").run(articleId);

    return timestamp;
}


function removeCheckpointTail(
    database: SqliteDatabase,
    articleId: string,
    messageId: string,
    anchor: Row,
    tail: ReturnType<typeof getCheckpointTail>,
) {
    if (tail.artifactIds.length > 0) {
        const timestamp = getCurrentTimestamp();
        database.prepare(`UPDATE editorial_artifacts SET rejected_at = ? WHERE id IN (${tail.artifactIds.map(() => "?").join(",")})`)
            .run(timestamp, ...tail.artifactIds);
    }

    database.prepare("DELETE FROM assistant_requests WHERE article_id = ? AND (created_at > ? OR (created_at = ? AND id >= ?))")
        .run(articleId, String(anchor.request_created_at), String(anchor.request_created_at), String(anchor.request_id));
    database.prepare(
        `DELETE FROM assistant_messages
        WHERE article_id = ? AND request_id IS NULL AND kind <> 'greeting'
            AND (created_at > ? OR (created_at = ? AND id >= ?))`
    )
        .run(articleId, String(anchor.created_at), String(anchor.created_at), messageId);
}


function appendRestoredRevision(database: SqliteDatabase, articleId: string, revisionId: string | undefined, timestamp: string): void {
    if (!revisionId)
        return;

    const historical = database.prepare("SELECT content FROM article_revisions WHERE id = ? AND article_id = ?").get(revisionId, articleId) as Row;
    insertArticleRevision(
        database,
        {
            revisionId: createId(),
            articleId,
            content: String(historical.content),
            provenance: { kind: REVISION_PROVENANCE_KIND.RESTORE, restoredFromRevisionId: revisionId },
            restoredFromRevisionId: revisionId,
            timestamp,
        }
    );
}
