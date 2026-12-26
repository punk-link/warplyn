import type { BrowserWindow, IpcMain, IpcRenderer } from "electron";
import { isDesktopShellCommand, type DesktopShellClient, type DesktopShellCommand } from "@skladno/shared";


export const desktopShellChannel = "skladno:desktop-shell";


type DesktopShellWindow = Pick<BrowserWindow, "minimize" | "isMaximized" | "maximize" | "unmaximize" | "isFullScreen" | "setFullScreen"> & {
    webContents: Pick<BrowserWindow["webContents"], "undo" | "redo" | "cut" | "copy" | "paste" | "selectAll" | "getZoomLevel" | "setZoomLevel">;
};


export function executeDesktopShellCommand(
    window: DesktopShellWindow,
    command: DesktopShellCommand,
    { checkForUpdates, quit }: { checkForUpdates(): void; quit(): void },
): void {
    const handlers = {
        close_window: quit,
        quit,
        check_for_updates: checkForUpdates,
        undo: () => window.webContents.undo(),
        redo: () => window.webContents.redo(),
        cut: () => window.webContents.cut(),
        copy: () => window.webContents.copy(),
        paste: () => window.webContents.paste(),
        select_all: () => window.webContents.selectAll(),
        zoom_in: () => window.webContents.setZoomLevel(window.webContents.getZoomLevel() + 0.5),
        zoom_out: () => window.webContents.setZoomLevel(window.webContents.getZoomLevel() - 0.5),
        reset_zoom: () => window.webContents.setZoomLevel(0),
        toggle_fullscreen: () => window.setFullScreen(!window.isFullScreen()),
        minimize_window: () => window.minimize(),
        toggle_maximize: () => toggleMaximize(window),
    } satisfies Record<DesktopShellCommand, () => void>;
    handlers[command]();
}


function toggleMaximize(window: DesktopShellWindow): void {
    if (window.isMaximized())
        window.unmaximize();
    else
        window.maximize();
}


export function registerDesktopShellAdapter(
    {
        ipcMain,
        window,
        checkForUpdates,
        quit,
    }: {
        ipcMain: IpcMain;
        window: BrowserWindow;
        checkForUpdates(): void;
        quit(): void;
    }
): void {
    ipcMain.on(
        desktopShellChannel,
        (event, command: unknown) => {
            if (event.sender !== window.webContents || !isDesktopShellCommand(command))
                return;

            executeDesktopShellCommand(window, command, { checkForUpdates, quit });
        }
    );
}


export function createDesktopShellClient(ipcRenderer: Pick<IpcRenderer, "send">): DesktopShellClient {
    return {
        execute(command) {
            if (isDesktopShellCommand(command))
                ipcRenderer.send(desktopShellChannel, command);
        },
    };
}
