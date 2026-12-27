import type { ApplicationServices } from "@skladno/server/electron";
import { type ElectronMessages, type TelemetryCaptureSource } from "@skladno/shared";
import type { Dialog, IpcMain, Shell } from "electron";


export interface DesktopSettingsAdapterOptions {
    ipcMain: IpcMain;
    shell: Pick<Shell, "openPath">;
    dialog: Pick<Dialog, "showMessageBox">;
    userDataPath: string;
    dataDirectory: string;
    createSnapshot(path: string): Promise<unknown>;
    readPersonalWords?(): Promise<string[]>;
    telemetry?: TelemetryCaptureSource;
    services: ApplicationServices;
    messages: ElectronMessages;
    chooseDirectory(): Promise<string | undefined>;
    chooseBackupSnapshot(directory: string): Promise<string | undefined>;
    requestCheckpoint(): Promise<boolean>;
    closeApplication(): void | Promise<void>;
    restart(): void;
}
