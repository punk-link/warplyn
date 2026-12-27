import type { Session } from "electron";
import { copyFileSync, existsSync, renameSync, rmSync } from "node:fs";
import { dirname } from "node:path";

import { restoreConnectionSettings, validateDatabaseSnapshot } from "@skladno/server/electron";
import { beginTelemetryCapture, type TelemetryCaptureSource } from "@skladno/shared";

import { readRuntimeSettings, updateRuntimeSettings, writeRuntimeSettings } from "../../runtime/read-runtime-settings.js";
import {
    applyAuthorSkillRestore,
    completeAuthorSkillRestore,
    getAuthorSkillBackupPath,
    hasAuthorSkillBackup,
    rollbackAuthorSkillRestore,
    validateAuthorSkillBackup,
} from "../backups/author-skill-backup.js";
import type { PendingRestore } from "../ports/pending-restore-contract.js";
import { PendingRestoreError } from "../errors/pending-restore-error.js";
import { restorePersonalDictionary, rollbackPersonalDictionary } from "../backups/personal-dictionary-backup.js";


function getDatabaseSidecars(databasePath: string): string[] {
    return [`${databasePath}-wal`, `${databasePath}-shm`, `${databasePath}-journal`];
}


function removeDatabase(databasePath: string): void {
    rmSync(databasePath, { force: true });
    for (const path of getDatabaseSidecars(databasePath))
        rmSync(path, { force: true });
}


function rollbackReadyRestore(
    state: {
        runtimePath: string;
        databasePath: string;
        originalPath: string;
        dataDirectory: string;
        originalMoved: boolean;
        restored: boolean;
        authorSkillsRestored: boolean;
    }
): void {
    if (state.restored)
        removeDatabase(state.databasePath);

    if (state.originalMoved && existsSync(state.originalPath))
        renameSync(state.originalPath, state.databasePath);

    if (state.authorSkillsRestored)
        rollbackAuthorSkillRestore(state.dataDirectory);

    updateRuntimeSettings(state.runtimePath, (current) => ({ ...current, pendingRestore: undefined }));
}


function applyReadyRestore(
    {
        runtimePath,
        databasePath,
        pending,
    }: {
        runtimePath: string;
        databasePath: string;
        pending: NonNullable<ReturnType<typeof readRuntimeSettings>["pendingRestore"]>;
    }
): void {
    const originalPath = `${databasePath}.before-restore`;
    const progress = { originalMoved: false, restored: false, authorSkillsRestored: false };
    const dataDirectory = dirname(databasePath);
    const restoresAuthorSkills = hasAuthorSkillBackup(pending.stagedSnapshotPath);
    try {
        const temporary = prepareRestoreDatabase(databasePath, pending);
        prepareRestoreSwap(databasePath, originalPath);
        progress.originalMoved = existsSync(databasePath);
        if (progress.originalMoved)
            renameSync(databasePath, originalPath);

        renameSync(temporary, databasePath);
        progress.restored = true;
        if (restoresAuthorSkills) {
            progress.authorSkillsRestored = true;
            applyAuthorSkillRestore({ dataDirectory, snapshotPath: pending.stagedSnapshotPath });
        }

        updateRuntimeSettings(runtimePath, (current) => ({ ...current, pendingRestore: { ...pending, phase: "applied" } }));
    } catch (error) {
        rollbackReadyRestore({ runtimePath, databasePath, originalPath, dataDirectory, ...progress });
        throw new PendingRestoreError(error);
    }
}


function prepareRestoreDatabase(
    databasePath: string,
    pending: NonNullable<ReturnType<typeof readRuntimeSettings>["pendingRestore"]>,
): string {
    const temporary = `${databasePath}.restore`;
    validateDatabaseSnapshot(pending.stagedSnapshotPath);
    validateDatabaseSnapshot(pending.recoverySnapshotPath);
    validateAuthorSkillBackup(pending.stagedSnapshotPath);
    validateAuthorSkillBackup(pending.recoverySnapshotPath);
    copyFileSync(pending.stagedSnapshotPath, temporary);
    restoreConnectionSettings(temporary, databasePath);
    validateDatabaseSnapshot(temporary);

    return temporary;
}


function prepareRestoreSwap(databasePath: string, originalPath: string): void {
    removeDatabase(originalPath);
    for (const path of getDatabaseSidecars(databasePath))
        rmSync(path, { force: true });
}


/** Applies a validated, private staged snapshot before SQLite opens. */
export function applyPendingRestore(
    {
        runtimePath,
        databasePath,
        telemetry,
        personalDictionary,
    }: {
        runtimePath: string;
        databasePath: string;
        telemetry?: TelemetryCaptureSource;
        personalDictionary?: Pick<
            Session,
        "listWordsInSpellCheckerDictionary" | "addWordToSpellCheckerDictionary" | "removeWordFromSpellCheckerDictionary"
        >;
    }
): PendingRestore | undefined {
    const runtime = readRuntimeSettings(runtimePath);
    const pending = runtime.pendingRestore;
    if (!pending)
        return undefined;

    const capture = beginTelemetryCapture(telemetry);
    const originalPath = `${databasePath}.before-restore`;
    const dataDirectory = dirname(databasePath);
    const restoresAuthorSkills = hasAuthorSkillBackup(pending.stagedSnapshotPath);
    const dictionaryJournalPath = `${pending.stagedSnapshotPath}.personal-restore.json`;
    try {
        if (pending.phase === "ready")
            applyReadyRestore({ runtimePath, databasePath, pending });
    } catch (error) {
        capture({ kind: "recovery_finished", recovery: "restore", outcome: "failed", failure: "persistence" });
        throw error;
    }

    return {
        complete: async () => {
            validateAuthorSkillBackup(pending.stagedSnapshotPath);
            if (personalDictionary)
                await restorePersonalDictionary(getAuthorSkillBackupPath(pending.stagedSnapshotPath), dictionaryJournalPath, personalDictionary);

            removeDatabase(originalPath);
            rmSync(pending.stagedSnapshotPath, { force: true });
            rmSync(getAuthorSkillBackupPath(pending.stagedSnapshotPath), { recursive: true, force: true });
            if (restoresAuthorSkills)
                completeAuthorSkillRestore(dataDirectory);

            writeRuntimeSettings(runtimePath, { ...readRuntimeSettings(runtimePath), pendingRestore: undefined });
            rmSync(dictionaryJournalPath, { force: true });
            capture({ kind: "recovery_finished", recovery: "restore", outcome: "completed" });
        },
        rollback: async () => {
            try {
                if (personalDictionary)
                    await rollbackPersonalDictionary(dictionaryJournalPath, personalDictionary);
            } finally {
                capture({ kind: "recovery_finished", recovery: "restore", outcome: "failed", failure: "persistence" });
                validateDatabaseSnapshot(pending.recoverySnapshotPath);
                removeDatabase(databasePath);
                copyFileSync(pending.recoverySnapshotPath, databasePath);
                rmSync(pending.stagedSnapshotPath, { force: true });
                rmSync(getAuthorSkillBackupPath(pending.stagedSnapshotPath), { recursive: true, force: true });
                if (restoresAuthorSkills)
                    rollbackAuthorSkillRestore(dataDirectory);

                writeRuntimeSettings(runtimePath, { ...readRuntimeSettings(runtimePath), pendingRestore: undefined });
            }
        },
    };
}
