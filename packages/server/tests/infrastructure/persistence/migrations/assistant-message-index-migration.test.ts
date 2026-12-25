import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";
import { createTestPersistence } from "../../../../test-support/create-test-persistence.js";
import { openDatabase } from "../../../../src/infrastructure/persistence/database/database.js";
import { migrations } from "../../../../src/infrastructure/persistence/migrations/migrations.js";


function readAuthorRecords(database: DatabaseSync) {
    return ["articles", "article_revisions", "assistant_requests", "assistant_messages"]
        .map((table) => database.prepare(`SELECT * FROM ${table} ORDER BY id`).all());
}


function assertRequestQueriesUseIndex(database: DatabaseSync): void {
    const queries = [
        "SELECT content, skill_offset FROM assistant_messages WHERE request_id = ? AND role = 'author' ORDER BY created_at, id LIMIT 1",
        "UPDATE assistant_messages SET content = 'updated', updated_at = 'now' WHERE request_id = ? AND role = 'author'",
        "SELECT 1 FROM assistant_messages WHERE request_id = ? AND kind = 'status'",
        "DELETE FROM assistant_messages WHERE request_id = ?",
    ];
    for (const query of queries) {
        const plan = database.prepare(`EXPLAIN QUERY PLAN ${query}`).all("legacy-request").map((row) => String(row.detail)).join("\n");
        const usingCoveringIndexPattern = /USING (?:COVERING )?INDEX assistant_messages_request_role_created/;
        assert.match(plan, usingCoveringIndexPattern, query);
        const scanAssistantMessagesPattern = /SCAN assistant_messages|USE TEMP B-TREE/;
        assert.doesNotMatch(plan, scanAssistantMessagesPattern, query);
    }
}


test(
    "upgrading schema 22 indexes request messages without changing Author records",
    () => {
        const directory = mkdtempSync(join(tmpdir(), "warplyn-assistant-index-"));
        const path = join(directory, "skladno.sqlite");
        let database = new DatabaseSync(path);
        try {
            database.exec(
                "PRAGMA foreign_keys = ON; CREATE TABLE schema_migrations (version INTEGER PRIMARY KEY, name TEXT NOT NULL, applied_at TEXT NOT NULL)"
            );
            for (const migration of migrations.filter((item) => item.version <= 22)) {
                database.exec(migration.sql);
                database.prepare("INSERT INTO schema_migrations VALUES (?, ?, ?)").run(migration.version, migration.name, "2026-10-03");
            }

            const persistence = createTestPersistence(database);
            const article = { id: "legacy-article", currentRevisionId: "legacy-revision" };
            database.prepare("INSERT INTO articles (id, title, created_at, updated_at) VALUES (?, ?, ?, ?)")
                .run(article.id, "Migration fixture", "2026-10-03", "2026-10-03");
            database.prepare("INSERT INTO article_revisions (id, article_id, content, provenance_json, created_at) VALUES (?, ?, ?, ?, ?)")
                .run(article.currentRevisionId, article.id, "Retained Article content.", "{}", "2026-10-03");
            database.prepare("UPDATE articles SET current_revision_id = ? WHERE id = ?").run(article.currentRevisionId, article.id);
            persistence.assistant.ensureGreeting(article.id);
            persistence.assistant.createRequest(
                {
                    id: "legacy-request",
                    articleId: article.id,
                    authorMessage: "Review this paragraph.",
                    scope: {
                        kind: "article",
                        baseRevisionId: article.currentRevisionId
                    }
                }
            );
            persistence.assistant.completeRequest(
                {
                    requestId: "legacy-request",
                    articleId: article.id,
                    responseKind: "proposal_prepared",
                    content: "Retained reply."
                }
            );
            const before = readAuthorRecords(database);
            database.close();

            database = openDatabase(path);
            assert.deepEqual(readAuthorRecords(database), before);
            assert.equal(createTestPersistence(database).assistant.getRequest("legacy-request")?.authorMessage, "Review this paragraph.");
            assert.equal(database.prepare("SELECT COUNT(*) AS count FROM schema_migrations WHERE version = 23").get()?.count, 1);
            assert.equal(database.prepare("SELECT COUNT(*) AS count FROM schema_migrations WHERE version = 26").get()?.count, 1);
            createTestPersistence(database).articles.setGeneratedRevisionDescription(article.id, article.currentRevisionId, "Retained description");
            assertRequestQueriesUseIndex(database);
            database.close();

            database = openDatabase(path);
            assert.deepEqual(readAuthorRecords(database), before);
            assert.equal(createTestPersistence(database).articles.getRevision(article.id, article.currentRevisionId)?.description, "Retained description");
            assertRequestQueriesUseIndex(database);
        } finally {
            database.close();
            rmSync(directory, { recursive: true, force: true });
        }
    }
);
