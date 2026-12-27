import { randomUUID } from "node:crypto";
import { sanitizeBackupConnectionSettings } from "@skladno/server/electron";
import { mkdir, rename, rm, stat } from "node:fs/promises";
import { join } from "node:path";
import { beginTimedTelemetryCapture, type TelemetryCaptureSource } from "@skladno/shared";
import { createAuthorSkillBackup, getAuthorSkillBackupPath } from "../../../infrastructure/recovery/backups/author-skill-backup.js";
import { captureAuthorSkillInventory } from "../../../infrastructure/recovery/backups/author-skill-backup-manifest.js";
import { runBackup } from "../../../infrastructure/recovery/backups/backup-lifecycle.js";


const backupTimestampPattern = /[:.]/g;


export function createNativeBackup(
    createSnapshot: (path: string) => Promise<unknown>,
    dataDirectory: string,
    backupDirectory: string,
    telemetry?: TelemetryCaptureSource,
    kind: "manual" | "automatic" = "manual",
    readPersonalWords?: () => Promise<string[]>,
): Promise<{ path: string; createdAt: string }> {
    return runBackup(() => writeNativeBackup(createSnapshot, dataDirectory, backupDirectory, telemetry, kind, readPersonalWords));
}


async function writeNativeBackup(
    createSnapshot: (path: string) => Promise<unknown>,
    dataDirectory: string,
    backupDirectory: string,
    telemetry: TelemetryCaptureSource | undefined,
    kind: "manual" | "automatic",
    readPersonalWords: (() => Promise<string[]>) | undefined,
): Promise<{ path: string; createdAt: string }> {
    const observed = beginTimedTelemetryCapture(telemetry);
    let path: string | undefined;
    let temporary: string | undefined;
    let snapshotCreated = false;
    try {
        const destination = await createBackupDestination(backupDirectory, kind);
        temporary = destination.temporary;
        path = destination.path;
        const expectedInventory = await captureAuthorSkillInventory(dataDirectory);
        const personalWords = await readPersonalWords?.();

        await writeSnapshot(createSnapshot, temporary, path);
        snapshotCreated = true;

        await completeBackupBundle(path, dataDirectory, expectedInventory, personalWords, observed);

        return { path, createdAt: destination.createdAt };
    } catch (error) {
        await removeFailedBackup(temporary, path, snapshotCreated);

        observed.capture({ kind: "backup_finished", outcome: "failed", elapsedMs: observed.elapsedMs(), failure: "unknown" });

        throw error;
    }
}


async function createBackupDestination(backupDirectory: string, kind: "manual" | "automatic") {
    await mkdir(backupDirectory, { recursive: true });
    const createdAt = new Date().toISOString();
    const prefix = kind === "automatic" ? "warplyn-automatic" : "warplyn-backup";
    const filename = `${prefix}-${createdAt.replaceAll(backupTimestampPattern, "-")}-${randomUUID()}.sqlite`;
    const temporary = join(backupDirectory, `.${filename}.${randomUUID()}.tmp`);

    return { path: join(backupDirectory, filename), temporary, createdAt };
}


async function completeBackupBundle(
    path: string,
    dataDirectory: string,
    expectedInventory: Awaited<ReturnType<typeof captureAuthorSkillInventory>>,
    personalWords: string[] | undefined,
    observed: ReturnType<typeof beginTimedTelemetryCapture>
): Promise<void> {
    if ((await stat(path)).size === 0)
        throw new Error("Backup is empty.");

    await createAuthorSkillBackup({ dataDirectory, snapshotPath: path, expectedInventory, personalWords });
    observed.capture({ kind: "backup_finished", outcome: "completed", elapsedMs: observed.elapsedMs() });
}


async function writeSnapshot(createSnapshot: (path: string) => Promise<unknown>, temporary: string, path: string): Promise<void> {
    await createSnapshot(temporary);
    sanitizeBackupConnectionSettings(temporary);
    await rename(temporary, path);
}


async function removeFailedBackup(temporary: string | undefined, path: string | undefined, snapshotCreated: boolean): Promise<void> {
    if (temporary)
        await rm(temporary, { force: true });

    if (path && snapshotCreated) {
        await rm(path, { force: true });
        await rm(getAuthorSkillBackupPath(path), { recursive: true, force: true });
    }
}
