import { join } from "node:path";
import { app, BrowserWindow } from "electron";

export const rendererUrl = "http://127.0.0.1:5173";


export async function loadRenderer(window: BrowserWindow): Promise<void> {
    await window.webContents.session.clearCache();

    if (app.isPackaged) {
        await window.loadFile(join(process.resourcesPath, "dist", "index.html"));

        return;
    }

    const maxFetchAttempts = 40;
    for (let attempt = 0; attempt < maxFetchAttempts; attempt += 1) {
        if (await isRendererDevelopmentServerReady()) {
            await window.loadURL(rendererUrl);

            return;
        }

        await new Promise((resolve) => setTimeout(resolve, 250));
    }

    throw new Error(`Could not load the Warplyn renderer at ${rendererUrl}.`);
}


export async function isRendererDevelopmentServerReady(): Promise<boolean> {
    try {
        return (await fetch(rendererUrl)).ok;
    } catch {
        return false;
    }
}
