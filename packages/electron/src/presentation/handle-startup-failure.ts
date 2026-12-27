import { app, dialog } from "electron";
import type { ElectronMessages } from "@skladno/shared";
import { PendingRestoreError } from "../infrastructure/recovery/errors/pending-restore-error.js";
import type { createTelemetryOwner } from "../infrastructure/telemetry/telemetry-owner.js";


export async function handleStartupFailure(
    error: unknown,
    messages: ElectronMessages,
    telemetry: ReturnType<typeof createTelemetryOwner> | undefined,
    closeApplication: (() => Promise<void>) | undefined
) {
    telemetry?.capture({ kind: "app_failure", source: "startup", failure: error instanceof PendingRestoreError ? "persistence" : "unknown" });
    if (!app.isPackaged)
        console.error("Warplyn startup failed.", error);

    const message = error instanceof PendingRestoreError ? messages["electron.restoreFailed.message"] : messages["electron.startFailed.message"];
    const title = error instanceof PendingRestoreError ? messages["electron.restoreFailed.title"] : messages["electron.startFailed.title"];
    dialog.showErrorBox(title, message);
    await closeApplication?.();
    app.quit();
}
