import {
    hydrateAssistantMessageHistory, type ArticleRevision, type AssistantCheckpointDraftMode, type AssistantCheckpointPreview,
    type AssistantEditCandidate, type AssistantEditMode, type AssistantMessage, type AssistantRequest,
    type AssistantRequestScope, type AssistantResponseKind, type AssistantSkillSource, type RestoreAssistantCheckpointResult,
} from "@skladno/shared";

import type { SqliteDatabase } from "../../database/database.js";
import { createId, getCurrentTimestamp, type Row } from "../repository-utils.js";
import { applyAssistantEdit, previewAssistantEdit } from "./assistant-edit-queries.js";
import { mapAssistantMessageFromRow } from "./assistant-record-mappers.js";
import { listAssistantMessageHistory, listConversationHistory } from "./assistant-history-queries.js";
import { mapAssistantRequestFromRow } from "./assistant-request-mappers.js";
import { AssistantCheckpointRepository } from "./assistant-checkpoint-repository.js";


export class AssistantRepository {
    private completionDepth = 0;


    private readonly checkpoints: AssistantCheckpointRepository;


    constructor(private readonly database: SqliteDatabase) {
        this.checkpoints = new AssistantCheckpointRepository(database, (articleId) => this.listMessages(articleId));
    }


    getEditMode(articleId: string, defaultMode: AssistantEditMode): AssistantEditMode {
        const saved = this.database.prepare("SELECT mode FROM assistant_conversation_modes WHERE article_id = ?").get(articleId) as Row | undefined;
        if (saved)
            return String(saved.mode) === "direct" ? "direct" : "review";

        const existing = this.database.prepare("SELECT 1 FROM assistant_requests WHERE article_id = ? LIMIT 1").get(articleId);
        const mode = existing ? "review" : defaultMode;
        this.database.prepare("INSERT INTO assistant_conversation_modes (article_id, mode) VALUES (?, ?)").run(articleId, mode);

        return mode;
    }


    setEditMode(articleId: string, mode: AssistantEditMode): AssistantEditMode {
        this.database.prepare(
            "INSERT INTO assistant_conversation_modes (article_id, mode) VALUES (?, ?) ON CONFLICT(article_id) DO UPDATE SET mode = excluded.mode"
        ).run(articleId, mode);
        return mode;
    }


    previewEdit(articleId: string, messageId: string): { previousContent: string; content: string } | undefined {
        return previewAssistantEdit(this.database, articleId, messageId);
    }


    applyEdit(articleId: string, messageId: string, description?: string): ArticleRevision {
        return this.completeRun(() => applyAssistantEdit(this.database, articleId, messageId, description));
    }


    ensureGreeting(articleId: string): void {
        const exists = this.database.prepare("SELECT 1 FROM assistant_messages WHERE article_id = ? AND kind = 'greeting' LIMIT 1").get(articleId);
        if (exists)
            return;

        const timestamp = getCurrentTimestamp();
        this.database.prepare("INSERT INTO assistant_messages (id, article_id, role, kind, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)")
            .run(createId(), articleId, "assistant", "greeting", "completed", timestamp, timestamp);
    }


    seedGreetings(): void {
        const articles = this.database.prepare("SELECT id FROM articles").all() as Row[];
        for (const article of articles)
            this.ensureGreeting(String(article.id));
    }


    listMessages(articleId: string): AssistantMessage[] {
        return hydrateAssistantMessageHistory(this.listMessageHistory(articleId));
    }


    listMessageHistory(articleId: string) {
        this.ensureGreeting(articleId);
        return listAssistantMessageHistory(this.database, articleId);
    }


    listConversationHistory(articleId: string, limit?: number) {
        return listConversationHistory(this.database, articleId, limit);
    }


    createRequest(
        input: { id: string; articleId: string; authorMessage?: string; scope: AssistantRequestScope; explicitSkillId?: string;
            skillOffset?: number; targetLanguage?: string; retryOfRequestId?: string }
    ): AssistantRequest {
        if (this.database.prepare("SELECT 1 FROM assistant_requests WHERE id = ?").get(input.id))
            throw new Error("Assistant request already exists.");

        const timestamp = getCurrentTimestamp();
        this.database.exec("BEGIN IMMEDIATE;");
        try {
            this.database.prepare((
                `INSERT INTO assistant_requests (id, article_id, base_revision_id, scope_json, explicit_skill_id, target_language, status, retry_of_request_id,
                    created_at, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
            )
                .run(
                    input.id,
                    input.articleId,
                    input.scope.baseRevisionId,
                    JSON.stringify(input.scope),
                    input.explicitSkillId ?? null,
                    input
                        .targetLanguage ?? null,
                    "running",
                    input.retryOfRequestId ?? null,
                    timestamp,
                    timestamp
                );
            this.database.prepare((
                `INSERT INTO assistant_messages (id, article_id, request_id, role, kind, status, content, skill_offset, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
            )
                .run(
                    createId(),
                    input.articleId,
                    input.id,
                    "author",
                    "message",
                    "completed",
                    input.authorMessage ?? "",
                    input
                        .skillOffset ?? null,
                    timestamp,
                    timestamp
                );
            this.database.exec("COMMIT;");
        } catch (error) {
            this.database.exec("ROLLBACK;");
            throw error;
        }

        return this.getRequest(input.id)!;
    }


    setAuthorMessage(requestId: string, content: string): void {
        this.database.prepare("UPDATE assistant_messages SET content = ?, updated_at = ? WHERE request_id = ? AND role = 'author'").run(
            content,
            getCurrentTimestamp(),
            requestId
        );
    }


    resolveRequest(requestId: string, skillId: string | undefined, source: AssistantSkillSource | undefined): void {
        this.database.prepare("UPDATE assistant_requests SET resolved_skill_id = ?, skill_source = ?, updated_at = ? WHERE id = ?")
            .run(skillId ?? null, source ?? null, getCurrentTimestamp(), requestId);
        this.database.prepare("UPDATE assistant_messages SET skill_id = ?, updated_at = ? WHERE request_id = ? AND role = 'author'")
            .run(skillId ?? null, getCurrentTimestamp(), requestId);
    }


    setExecution(requestId: string, capability: string, status: "started" | "completed" | "failed" | "cancelled" = "started"): void {
        const timestamp = getCurrentTimestamp();
        this.database.prepare("UPDATE assistant_requests SET capability_name = ?, updated_at = ? WHERE id = ?").run(capability, timestamp, requestId);
        if (status === "started") {
            this.database.prepare((
                `INSERT INTO assistant_capability_executions (request_id, capability_name, status, base_revision_id, started_at)
                SELECT id, ?, 'started', base_revision_id, ?
                FROM assistant_requests
                WHERE id = ?`)
            )
                .run(capability, timestamp, requestId);
            return;
        }

        this.database.prepare((
            `UPDATE assistant_capability_executions
            SET status = ?, completed_at = ?
            WHERE id = (
            SELECT id
            FROM assistant_capability_executions
            WHERE request_id = ? AND capability_name = ? AND status = 'started'
            ORDER BY id DESC
            LIMIT 1)`)
        )
            .run(status, timestamp, requestId, capability);
    }


    completeRun<T>(run: () => T): T {
        if (this.completionDepth > 0)
            return run();

        this.database.exec("BEGIN IMMEDIATE;");
        this.completionDepth += 1;
        try {
            const result = run();
            this.database.exec("COMMIT;");
            return result;
        } catch (error) {
            this.database.exec("ROLLBACK;");
            throw error;
        } finally {
            this.completionDepth -= 1;
        }
    }


    completeRequest(
        input: { requestId: string; articleId: string; skillId?: string; responseKind: AssistantResponseKind; content: string;
            proposalContent?: string; editorialArtifactId?: string; editCandidate?: AssistantEditCandidate; directEdit?: boolean; editDescription
            ?: string }
    ): AssistantMessage {
        const timestamp = getCurrentTimestamp();
        const messageId = createId();
        return this.completeRun(
            () => {
                this.database.prepare((
                    `INSERT INTO assistant_messages (id, article_id, request_id, role, kind, status, content, proposal_content, skill_id, response_kind,
                    editorial_artifact_id, edit_candidate_json, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
                )
                    .run(
                        messageId,
                        input.articleId,
                        input.requestId,
                        "assistant",
                        "response",
                        "completed",
                        input.content,
                        input
                            .proposalContent ?? null,
                        input.skillId ?? null,
                        input.responseKind,
                        input.editorialArtifactId ?? null,
                        input
                            .editCandidate ? JSON.stringify(input.editCandidate) : null,
                        timestamp,
                        timestamp
                    );
                this.database.prepare("UPDATE assistant_requests SET status = 'completed', updated_at = ? WHERE id = ?").run(timestamp, input.requestId);
                if (input.directEdit && input.editCandidate)
                    this.applyEdit(input.articleId, messageId, input.editDescription);

                return mapAssistantMessageFromRow(this.database.prepare("SELECT * FROM assistant_messages WHERE id = ?").get(messageId) as Row);
            }
        );
    }


    rejectTranslation(articleId: string, editorialArtifactId: string): boolean {
        return this.completeRun(
            () => {
                const timestamp = getCurrentTimestamp();
                const changed = this.database.prepare((
                    `UPDATE assistant_messages
                SET status = 'rejected', updated_at = ?
                WHERE article_id = ? AND editorial_artifact_id = ? AND response_kind = 'translation_proposal_prepared' AND status = 'completed'`)
                )
                    .run(timestamp, articleId, editorialArtifactId).changes > 0;
                if (changed)
                    this.database.prepare(
                        "UPDATE editorial_artifacts SET rejected_at = ? WHERE id = ? AND article_id = ? AND rejected_at IS NULL"
                    ).run(
                        timestamp,
                        editorialArtifactId,
                        articleId
                    );

                return changed;
            }
        );
    }


    previewCheckpoint(articleId: string, messageId: string): AssistantCheckpointPreview {
        return this.checkpoints.preview(articleId, messageId);
    }


    restoreCheckpoint(articleId: string, messageId: string, tailToken: string, draftMode?: AssistantCheckpointDraftMode): RestoreAssistantCheckpointResult {
        return this.checkpoints.restore(articleId, messageId, tailToken, draftMode);
    }


    failRequest(requestId: string, status: "failed" | "cancelled", errorCode: string): void {
        const timestamp = getCurrentTimestamp();
        this.database.exec("BEGIN IMMEDIATE;");
        try {
            const request = this.getRequest(requestId);
            if (!request || request.status === "completed") {
                this.database.exec("COMMIT;");
                return;
            }

            this.database.prepare("UPDATE assistant_requests SET status = ?, error_code = ?, updated_at = ? WHERE id = ?").run(
                status,
                errorCode,
                timestamp,
                requestId
            );
            this.database.prepare(
                "UPDATE assistant_capability_executions SET status = ?, completed_at = ? WHERE request_id = ? AND status = 'started'"
            ).run(
                status,
                timestamp,
                requestId
            );
            this.database.prepare((
                `INSERT INTO assistant_messages (id, article_id, request_id, role, kind, status, created_at, updated_at)
                SELECT ?, article_id, id, 'assistant', 'status', ?, ?, ?
                FROM assistant_requests
                WHERE id = ? AND NOT EXISTS (
                SELECT 1
                FROM assistant_messages
                WHERE request_id = ? AND kind = 'status')`)
            )
                .run(createId(), status, timestamp, timestamp, requestId, requestId);
            this.database.exec("COMMIT;");
        } catch (error) {
            this.database.exec("ROLLBACK;");
            throw error;
        }
    }


    getRequest(requestId: string): AssistantRequest | undefined {
        const row = this.database.prepare("SELECT * FROM assistant_requests WHERE id = ?").get(requestId) as Row | undefined;
        if (!row)
            return undefined;

        return mapAssistantRequestFromRow(this.database, row);
    }
}
