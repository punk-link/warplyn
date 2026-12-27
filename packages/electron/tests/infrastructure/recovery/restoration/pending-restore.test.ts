import { openDatabase } from "@skladno/server/electron";
import type { TelemetryEvent } from "@skladno/shared";
import assert from "node:assert/strict";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

import { createAuthorSkillBackup } from "../../../../src/infrastructure/recovery/backups/author-skill-backup.js";
import { PendingRestoreError } from "../../../../src/infrastructure/recovery/errors/pending-restore-error.js";
import { applyPendingRestore } from "../../../../src/infrastructure/recovery/restoration/pending-restore.js";
import { readRuntimeSettings, writeRuntimeSettings } from "../../../../src/infrastructure/runtime/read-runtime-settings.js";


function writeSetting(path: string, value: string): void {
    const database = openDatabase(path);
    try {
        database.prepare("INSERT INTO app_settings (key, value_json, updated_at) VALUES (?, ?, ?)").run("restore-test", JSON.stringify(value), "2026-09-06T00:00:00.000Z");
    } finally {
        database.close();
    }
}


function readSetting(path: string): string {
    const database = openDatabase(path);
    try {
        return JSON.parse(String(database.prepare("SELECT value_json FROM app_settings WHERE key = 'restore-test'").get()?.value_json));
    } finally {
        database.close();
    }
}


test(
    "restore and rollback preserve destination connection metadata and model selections",
    async () => {
        const root = mkdtempSync(join(tmpdir(), "warplyn-restore-connections-"));
        const databasePath = join(root, "warplyn.sqlite");
        const stagedSnapshotPath = join(root, "selected.sqlite");
        const recoverySnapshotPath = join(root, "recovery.sqlite");
        const runtimePath = join(root, "runtime-settings.json");
        const keys = ["application-ai-connections", "application-model-preferences", "application-app-model"];
        writeSetting(databasePath, "active");
        const database = openDatabase(databasePath);
        const connections = {
            activeConnectionId: "managed",
            connections: [
                { id: "managed", label: "OpenAI", provider: "openai", credentialSource: { kind: "managed" }, active: true, status: "connected" },
                { id: "environment", label: "Anthropic", provider: "anthropic", credentialSource: { kind: "environment-variable", environmentVariableName: "RESTORE_TEST_KEY" }, active: true, status: "connected" },
            ]
        };
        const model = JSON.stringify(["managed", "model"]);
        const settings = [connections, { defaultModel: model, skillOverrides: {} }, { model }];
        for (const [index, key] of keys.entries())
            database.prepare("INSERT INTO app_settings (key, value_json, updated_at) VALUES (?, ?, ?)").run(key, JSON.stringify(settings[index]), "2026-09-30");

        database.close();
        copyFileSync(databasePath, recoverySnapshotPath);
        copyFileSync(databasePath, stagedSnapshotPath);
        const imported = openDatabase(stagedSnapshotPath);
        imported.prepare("UPDATE app_settings SET value_json = ? WHERE key = ?")
            .run(JSON.stringify({ connections: [] }), keys[0]!);
        imported.prepare("UPDATE app_settings SET value_json = ? WHERE key = ?")
            .run(JSON.stringify({ model: "foreign-model" }), keys[2]!);
        imported.close();
        const sourceSnapshot = readFileSync(stagedSnapshotPath);
        writeRuntimeSettings(runtimePath, { pendingRestore: { stagedSnapshotPath, recoverySnapshotPath, phase: "ready" } });

        try {
            const restore = applyPendingRestore({ runtimePath, databasePath });
            assert.ok(restore);
            const restored = openDatabase(databasePath);
            try {
                for (const [index, key] of keys.entries()) {
                    const row = restored.prepare("SELECT value_json FROM app_settings WHERE key = ?").get(key);
                    assert.deepEqual(JSON.parse(String(row?.value_json)), settings[index]);
                }
            } finally {
                restored.close();
            }

            assert.equal(readSetting(databasePath), "active");
            assert.deepEqual(readFileSync(stagedSnapshotPath), sourceSnapshot);
            await restore.rollback();
            const recovered = openDatabase(databasePath);
            try {
                for (const [index, key] of keys.entries())
                    assert.deepEqual(JSON.parse(String(recovered.prepare("SELECT value_json FROM app_settings WHERE key = ?").get(key)?.value_json)), settings[index]);
            } finally {
                recovered.close();
            }
        } finally {
            rmSync(root, { recursive: true, force: true });
        }
    }
);


// product: settings.restore-local-backup
test(
    "staged restoration replaces active data only until a rollback is needed",
    async () => {
        const root = mkdtempSync(join(tmpdir(), "skladno-restore-"));
        const databasePath = join(root, "skladno.sqlite");
        const stagedSnapshotPath = join(root, "selected.sqlite");
        const recoverySnapshotPath = join(root, "recovery.sqlite");
        const runtimePath = join(root, "runtime-settings.json");
        const telemetry: TelemetryEvent[] = [];
        writeSetting(databasePath, "active");
        copyFileSync(databasePath, recoverySnapshotPath);
        writeSetting(stagedSnapshotPath, "restored");
        writeRuntimeSettings(runtimePath, { pendingRestore: { stagedSnapshotPath, recoverySnapshotPath, phase: "ready" } });

        try {
            const restore = applyPendingRestore({ runtimePath, databasePath, telemetry: { beginCapture: () => (event) => telemetry.push(event) } });
            assert.ok(restore);
            assert.equal(readSetting(databasePath), "restored");
            await restore.rollback();
            assert.equal(readSetting(databasePath), "active");
            assert.deepEqual(telemetry, [{ kind: "recovery_finished", recovery: "restore", outcome: "failed", failure: "persistence" }]);
        } finally {
            rmSync(root, { recursive: true, force: true });
        }
    }
);


test(
    "successful restoration removes only the staged backup",
    async () => {
        const root = mkdtempSync(join(tmpdir(), "skladno-restore-"));
        const databasePath = join(root, "skladno.sqlite");
        const stagedSnapshotPath = join(root, "selected.sqlite");
        const recoverySnapshotPath = join(root, "recovery.sqlite");
        const runtimePath = join(root, "runtime-settings.json");
        const telemetry: TelemetryEvent[] = [];
        writeSetting(databasePath, "active");
        copyFileSync(databasePath, recoverySnapshotPath);
        writeSetting(stagedSnapshotPath, "restored");
        writeRuntimeSettings(runtimePath, { pendingRestore: { stagedSnapshotPath, recoverySnapshotPath, phase: "ready" } });

        try {
            const restore = applyPendingRestore({ runtimePath, databasePath, telemetry: { beginCapture: () => (event) => telemetry.push(event) } });
            assert.ok(restore);
            await restore.complete();
            assert.equal(readSetting(databasePath), "restored");
            assert.deepEqual(telemetry, [{ kind: "recovery_finished", recovery: "restore", outcome: "completed" }]);
        } finally {
            rmSync(root, { recursive: true, force: true });
        }
    }
);


test(
    "staged restoration restores Author Skills alongside the database",
    async () => {
        const root = mkdtempSync(join(tmpdir(), "skladno-restore-skills-"));
        const databasePath = join(root, "skladno.sqlite");
        const stagedSnapshotPath = join(root, "selected.sqlite");
        const recoverySnapshotPath = join(root, "recovery.sqlite");
        const runtimePath = join(root, "runtime-settings.json");
        writeSetting(databasePath, "active");
        copyFileSync(databasePath, recoverySnapshotPath);
        writeSetting(stagedSnapshotPath, "restored");
        mkdirSync(join(root, "skills", "clarity"), { recursive: true });
        writeFileSync(join(root, "skills", "clarity", "SKILL.md"), "restored skill");
        await createAuthorSkillBackup({ dataDirectory: root, snapshotPath: stagedSnapshotPath });
        writeFileSync(join(root, "skills", "clarity", "SKILL.md"), "active skill");
        writeRuntimeSettings(runtimePath, { pendingRestore: { stagedSnapshotPath, recoverySnapshotPath, phase: "ready" } });

        try {
            const restore = applyPendingRestore({ runtimePath, databasePath });
            assert.ok(restore);
            assert.equal(readSetting(databasePath), "restored");
            assert.equal(readFileSync(join(root, "skills", "clarity", "SKILL.md"), "utf8"), "restored skill");
            await restore.complete();
        } finally {
            rmSync(root, { recursive: true, force: true });
        }
    }
);


test(
    "leaves active data unchanged when a pending restore cannot be applied",
    () => {
        const root = mkdtempSync(join(tmpdir(), "skladno-restore-"));
        const databasePath = join(root, "skladno.sqlite");
        const stagedSnapshotPath = join(root, "selected.sqlite");
        const recoverySnapshotPath = join(root, "recovery.sqlite");
        const runtimePath = join(root, "runtime-settings.json");
        const telemetry: TelemetryEvent[] = [];
        writeSetting(databasePath, "active");
        copyFileSync(databasePath, recoverySnapshotPath);
        writeFileSync(stagedSnapshotPath, "not a SQLite database");
        writeRuntimeSettings(runtimePath, { pendingRestore: { stagedSnapshotPath, recoverySnapshotPath, phase: "ready" } });

        try {
            assert.throws(() => applyPendingRestore({ runtimePath, databasePath, telemetry: { beginCapture: () => (event) => telemetry.push(event) } }), PendingRestoreError);
            assert.equal(readSetting(databasePath), "active");
            assert.equal(readRuntimeSettings(runtimePath).pendingRestore, undefined);
            assert.deepEqual(telemetry, [{ kind: "recovery_finished", recovery: "restore", outcome: "failed", failure: "persistence" }]);
        } finally {
            rmSync(root, { recursive: true, force: true });
        }
    }
);
