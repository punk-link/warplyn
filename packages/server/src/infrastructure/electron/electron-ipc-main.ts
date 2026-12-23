import type { ElectronInvokeResult } from "@skladno/shared";
import type { ElectronIpcMainEvent } from "./electron-ipc-main-event.js";


export interface ElectronIpcMain {
    handle(channel: string, listener: (event: ElectronIpcMainEvent, request: unknown) => Promise<ElectronInvokeResult> | ElectronInvokeResult): void;
    on(channel: string, listener: (event: ElectronIpcMainEvent, payload: unknown) => void): void;
}
