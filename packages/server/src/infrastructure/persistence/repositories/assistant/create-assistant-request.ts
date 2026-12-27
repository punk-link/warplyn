import type { AssistantRequest, AssistantRequestScope } from "@skladno/shared";
import type { SqliteDatabase } from "../../database/database.js";
import { createId, getCurrentTimestamp } from "../repository-utils.js";


export function createAssistantRequest(
    database: SqliteDatabase,
    input: { id: string; articleId: string; authorMessage?: string; scope: AssistantRequestScope; explicitSkillId?: string;
        skillOffset?: number; targetLanguage?: string; retryOfRequestId?: string },
    getRequest: (id: string) => AssistantRequest | undefined
): AssistantRequest {
    if (database.prepare("SELECT 1 FROM assistant_requests WHERE id = ?").get(input.id))
        throw new Error("Assistant request already exists.");

    const timestamp = getCurrentTimestamp();
    database.exec("BEGIN IMMEDIATE;");
    try {
        database.prepare(
            (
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
        insertAuthorMessage(database, input, timestamp);
        database.exec("COMMIT;");
    } catch (error) {
        database.exec("ROLLBACK;");
        throw error;
    }

    return getRequest(input.id)!;
}


function insertAuthorMessage(database: SqliteDatabase, input: Parameters<typeof createAssistantRequest>[1], timestamp: string): void {
    database.prepare(
        (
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
}

