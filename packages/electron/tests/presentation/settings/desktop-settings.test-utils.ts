import { openDatabase } from "@skladno/server/electron";
import { getElectronMessagesFor, type TelemetryEvent } from "@skladno/shared";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { registerDesktopSettingsAdapter } from "../../../src/presentation/settings/desktop-settings.js";


export function setup(
    response: number,
    backupChecked = false,
    backupFails = false,
    configuredDataDirectory?: string,
    backupConfigured = true,
    chooseDirectory?: (paths: { root: string; dataDirectory: string }) => string | undefined,
) {
    const { root, dataDirectory, backupDirectory, userDataPath } = createSettingsDirectories(backupConfigured);

    const ipc = createSettingsIpc();
    const confirmation = createConfirmationObserver(response, backupChecked);
    const lifecycle = createLifecycleObserver(dataDirectory);
    const telemetry: TelemetryEvent[] = [];
    registerDesktopSettingsAdapter(
        {
            ipcMain: ipc.main as never,
            shell: { openPath: async () => "" },
            dialog: confirmation.dialog as never,
            userDataPath,
            dataDirectory: configuredDataDirectory ?? dataDirectory,
            createSnapshot: async (path) => {
                if (backupFails)
                    throw new Error("backup failed");

                const snapshot = openDatabase(path);
                snapshot.close();
            },
            telemetry: { beginCapture: () => (event) => telemetry.push(event) },
            services: {} as never,
            messages: getElectronMessagesFor("en"),
            chooseDirectory: async () => chooseDirectory?.({ root, dataDirectory }),
            chooseBackupSnapshot: async () => undefined,
            requestCheckpoint: async () => true,
            closeApplication: lifecycle.close,
            restart: lifecycle.quit,
        }
    );

    return {
        root,
        dataDirectory,
        backupDirectory,
        checkboxLabel: confirmation.label,
        checkboxInitiallyChecked: confirmation.initiallyChecked,
        ...ipc.invocations,
        closed: lifecycle.closed,
        quit: lifecycle.restarted,
        telemetry: () => telemetry,
        cleanup: () => rmSync(root, { recursive: true, force: true }),
    };
}


function createSettingsIpc() {
    let handler: ((event: unknown, request: unknown) => Promise<unknown>) | undefined;
    return {
        main: {
            handle: (_channel: string, listener: (event: unknown, request: unknown) => Promise<unknown>) => {
                handler = listener;
            }
        },
        invocations: createSettingsInvocations(() => handler),
    };
}


function createLifecycleObserver(dataDirectory: string) {
    let closed = false;
    let quit = false;
    return {
        close: () => {
            assert.equal(existsSync(dataDirectory), true);
            closed = true;
        },
        quit: () => {
            quit = true;
        },
        closed: () => closed,
        restarted: () => quit,
    };
}


function createSettingsDirectories(backupConfigured: boolean) {
    const root = mkdtempSync(join(tmpdir(), "skladno-delete-test-"));
    const dataDirectory = join(root, "data");
    const backupDirectory = join(root, "backups");
    const userDataPath = join(root, "user-data");
    mkdirSync(dataDirectory);
    mkdirSync(backupDirectory);
    mkdirSync(userDataPath);
    writeFileSync(join(dataDirectory, "skladno.sqlite"), "author data");
    writeFileSync(join(root, "unrelated.txt"), "keep");
    if (backupConfigured)
        writeFileSync(join(userDataPath, "runtime-settings.json"), JSON.stringify({ backupDirectory }));

    return { root, dataDirectory, backupDirectory, userDataPath };
}


function createConfirmationObserver(response: number, backupChecked: boolean) {
    let checkboxLabel: string | undefined;
    let checkboxInitiallyChecked: boolean | undefined;
    return {
        dialog: {
            showMessageBox: async (options: { checkboxLabel?: string; checkboxChecked?: boolean }) => {
                checkboxLabel = options.checkboxLabel;
                checkboxInitiallyChecked = options.checkboxChecked;
                return { response, checkboxChecked: backupChecked };
            }
        },
        label: () => checkboxLabel,
        initiallyChecked: () => checkboxInitiallyChecked,
    };
}


function createSettingsInvocations(getHandler: () => ((event: unknown, request: unknown) => Promise<unknown>) | undefined) {
    return {
        invoke: async () => getHandler()?.({}, { method: "deleteLocalData", args: [] }),
        invokeRestore: async () => getHandler()?.({}, { method: "restoreNativeBackup", args: [] }),
        invokeChooseBackupDirectory: async () => getHandler()?.({}, { method: "chooseBackupDirectory", args: [] }),
        invokeCreateBackup: async () => getHandler()?.({}, { method: "createNativeBackup", args: [] }),
    };
}
