import type { BrowserWindow } from "electron";
import type { TelemetryCapture } from "@skladno/shared";
import { isExternalWebUrl, isRendererNavigation } from "../infrastructure/window/window-policy.js";
import { writeWindowBounds } from "../infrastructure/window/window-state.js";
import { createApplicationFailureEvent } from "./telemetry/application-failure-telemetry.js";


export function registerMainWindowNavigation(
    window: BrowserWindow,
    { packaged, rendererUrl, openExternal, telemetry }: {
        packaged: boolean; rendererUrl: string; openExternal: (url: string) => Promise<unknown>; telemetry?: { capture: TelemetryCapture };
    }
): void {
    window.webContents.setWindowOpenHandler(
        ({ url }) => {
            if (isExternalWebUrl(url))
                void openExternal(url);

            return { action: "deny" };
        }
    );
    window.webContents.on(
        "will-navigate",
        (event, url) => {
            if (!packaged && isRendererNavigation(url, rendererUrl))
                return;

            event.preventDefault();
            if (isExternalWebUrl(url))
                void openExternal(url);
        }
    );
    window.webContents.on(
        "render-process-gone",
        (_event, details) => {
            const failure = createApplicationFailureEvent("renderer", details.reason);
            if (failure)
                telemetry?.capture(failure);
        }
    );

}


export function registerMainWindowLifecycle(
    window: BrowserWindow,
    statePath: string,
    { isClosing, quit, closed }: {
        isClosing: () => boolean; quit: () => Promise<void>; closed: () => void;
    }
): void {
    window.on(
        "close",
        (event) => {
            if (isClosing())
                return;

            event.preventDefault();
            void quit();
        }
    );

    window.on(
        "closed",
        () => {
            closed();
        }
    );

    window.on(
        "resized",
        () => {
            if (!window.isMaximized() && !window.isMinimized())
                writeWindowBounds(statePath, window.getBounds());
        }
    );

    window.on(
        "moved",
        () => {
            if (!window.isMaximized() && !window.isMinimized())
                writeWindowBounds(statePath, window.getBounds());
        }
    );

}

