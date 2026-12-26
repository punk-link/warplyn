import { beginTimedTelemetryCapture, type TelemetryCaptureSource } from "@skladno/shared";
import { mkdir, rename, rm, stat } from "node:fs/promises";
import { join } from "node:path";


export async function createUpdateSnapshot(
    createSnapshot: (path: string) => Promise<unknown>,
    directory: string,
    priorVersion: string,
    telemetry?: TelemetryCaptureSource,
): Promise<string> {
    const observed = beginTimedTelemetryCapture(telemetry);
    const path = join(directory, `skladno-before-${priorVersion}.sqlite`);
    const temporary = `${path}.tmp`;
    try {
        await mkdir(directory, { recursive: true });
        await createSnapshot(temporary);
        await rename(temporary, path);

        if ((await stat(path)).size === 0)
            throw new Error("Update snapshot is empty.");

        observed.capture({ kind: "backup_finished", outcome: "completed", elapsedMs: observed.elapsedMs() });

        return path;
    } catch (error) {
        await rm(temporary, { force: true });
        observed.capture({ kind: "backup_finished", outcome: "failed", elapsedMs: observed.elapsedMs(), failure: "unknown" });
        throw error;
    }
}


