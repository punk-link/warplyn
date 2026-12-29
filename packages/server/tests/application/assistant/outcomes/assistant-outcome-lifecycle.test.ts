import assert from "node:assert/strict";
import test from "node:test";
import { copyFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createLocalApplication } from "../../../../src/local-application.js";
import { AssistantOutcomeRun } from "../../../../src/application/assistant/outcomes/assistant-outcome-run.js";
import { SqliteBackupSnapshotCreator } from "../../../../src/infrastructure/persistence/backups/sqlite-backup-snapshot-creator.js";
import { invokeElectronApplication } from "../../../../src/infrastructure/electron/electron-ipc-invoke-adapter.js";

// Product scenarios: cross-cutting.assistant-local-outcomes
test(
    "local application, IPC, SQLite backup and restored application keep aggregate lifecycle separate",
    async () => {
        const directory = mkdtempSync(join(tmpdir(), "warplyn-outcomes-"));
        const config = {
            host: "127.0.0.1",
            port: 0,
            webOrigin: "http://localhost:5173",
            databasePath: join(directory, "warplyn.sqlite"),
            aiModel: "unused",
            aiSessionContinuationEnabled: false,
        };
        let application = createLocalApplication(config);
        try {
            const schema = application.database.prepare("SELECT name, sql FROM sqlite_schema ORDER BY name").all();
            const run = new AssistantOutcomeRun(application.services.assistant.outcomes);
            run.finish("completed", "proposal");
            const invoke = (method: string, args: unknown[] = []) => invokeElectronApplication({ method, args }, application.services, () => "unused");
            const read = await invoke("getAssistantOutcomeReport");
            assert.equal(read.ok, true);
            assert.equal(application.services.assistant.outcomes.snapshot().runs.count, 1);
            const invalid = await invoke("clearAssistantOutcomeReport", ["PRIVATE-argument"]);
            assert.deepEqual(invalid, { ok: false, error: { code: "invalid_request", status: 400 } });
            const invalidRead = await invoke("getAssistantOutcomeReport", ["PRIVATE-argument"]);
            assert.deepEqual(invalidRead, { ok: false, error: { code: "invalid_request", status: 400 } });
            assert.equal(application.services.assistant.outcomes.snapshot().runs.count, 1);
            const backup = await new SqliteBackupSnapshotCreator(application.database).createTemporary();
            try {
                assert.deepEqual(application.database.prepare("SELECT name, sql FROM sqlite_schema ORDER BY name").all(), schema);
                assert.equal(application.services.assistant.outcomes.snapshot().runs.count, 1);
                assert.deepEqual(await invoke("clearAssistantOutcomeReport"), { ok: true, value: undefined });
                assert.equal(application.services.assistant.outcomes.snapshot().runs.count, 0);
                new AssistantOutcomeRun(application.services.assistant.outcomes).finish("failed");
                application.database.close();
                copyFileSync(backup.path, config.databasePath);
                application = createLocalApplication(config);
                assert.equal(application.services.assistant.outcomes.snapshot().runs.count, 0);
                assert.deepEqual(application.database.prepare("SELECT name, sql FROM sqlite_schema ORDER BY name").all(), schema);
            } finally {
                await backup.cleanup();
            }
        } finally {
            application.database.close();
            rmSync(directory, { recursive: true, force: true });
        }
    }
);
