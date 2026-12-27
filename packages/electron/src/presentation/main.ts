import { createLocalApplication, loadServerConfig, registerElectronIpcApplicationAdapter } from "@skladno/server/electron";
import { defaultInterfaceLocale, getElectronMessagesFor, type ElectronMessages } from "@skladno/shared";
import { app, autoUpdater, BrowserWindow, dialog, ipcMain, Menu, screen, session, shell } from "electron";
import squirrelStartup from "electron-squirrel-startup";
import { dirname, join } from "node:path";
import { backup } from "node:sqlite";
import { requestDraftCheckpoint } from "../application/lifecycle/close-coordinator.js";
import { waitForBackups } from "../infrastructure/recovery/backups/backup-lifecycle.js";
import { createTelemetryOwner } from "../infrastructure/telemetry/telemetry-owner.js";
import { createWindowOptions, focusWindow } from "../infrastructure/window/window-policy.js";
import { readWindowBounds } from "../infrastructure/window/window-state.js";
import { registerDesktopArticleFilesAdapter } from "./articles/desktop-article-files.js";
import { handleStartupFailure } from "./handle-startup-failure.js";
import { loadRenderer, rendererUrl } from "./load-renderer.js";
import { openRuntimeApplication } from "./open-runtime-application.js";
import { createDesktopBackupScheduler } from "./settings/backups/desktop-backup-scheduler.js";
import { registerDesktopSettingsAdapter } from "./settings/desktop-settings.js";
import { registerDesktopSpelling } from "./settings/spelling/desktop-spelling-settings.js";
import { registerDesktopShellAdapter } from "./shell/desktop-shell.js";
import { registerMainWindowNavigation, registerMainWindowLifecycle } from "./register-main-window-events.js";
import { registerDesktopTelemetryAdapter } from "./telemetry/desktop-telemetry.js";
import { registerChildProcessTelemetry } from "./telemetry/register-child-process-telemetry.js";
import { createAppImageUpdater, getInstalledAppImage } from "./updates/adapters/appimage-updater.js";
import { createDesktopUpdateFetch } from "./updates/network/create-desktop-update-fetch.js";
import {
    createDesktopUpdateCoordinator,
    desktopUpdatesEvent,
    registerDesktopUpdatesAdapter,
    supportsNativeUpdates,
    supportsReleaseDiscovery,
} from "./updates/desktop-updates.js";
import { restartAppImage } from "./updates/recovery/restart-appimage.js";

const hiddenTestWindow = process.env.WARPLYN_ELECTRON_TEST_HIDDEN === "true";
let mainWindow: BrowserWindow | undefined;
let backups: ReturnType<typeof createDesktopBackupScheduler> | undefined;
let closeApplication: (() => Promise<void>) | undefined;
let closing = false;
const nativeMessages: ElectronMessages = { ...getElectronMessagesFor(defaultInterfaceLocale) };
let updates: ReturnType<typeof createDesktopUpdateCoordinator> | undefined;
let telemetry: ReturnType<typeof createTelemetryOwner> | undefined;


function focusMainWindow(): void {
    focusWindow(mainWindow, hiddenTestWindow);
}


async function quitFrom(window: BrowserWindow): Promise<void> {
    if (closing)
        return;

    closing = true;
    const checkpointed = await requestDraftCheckpoint(ipcMain, window.webContents);
    if (!checkpointed) {
        const { response } = await dialog.showMessageBox(
            window,
            {
                type: "warning",
                title: nativeMessages["electron.draftCheckpointFailed.title"],
                message: nativeMessages["electron.draftCheckpointFailed.message"],
                detail: nativeMessages["electron.draftCheckpointFailed.detail"],
                buttons: [nativeMessages["electron.draftCheckpointFailed.return"], nativeMessages["electron.draftCheckpointFailed.quit"]],
                defaultId: 0,
                cancelId: 0,
                noLink: true,
            }
        );

        if (response === 0) {
            closing = false;

            return;
        }
    }

    try {
        await closeApplication?.();
    } catch {
        dialog.showErrorBox(nativeMessages["electron.closeFailed.title"], nativeMessages["electron.closeFailed.message"]);
    } finally {
        closeApplication = undefined;
        closing = false;
        window.destroy();
        app.quit();
    }
}


async function createMainWindow(): Promise<void> {
    const statePath = join(app.getPath("userData"), "window-state.json");
    const displays = screen.getAllDisplays().map(({ workArea }) => workArea);
    const preload = join(import.meta.dirname, "preload.cjs");
    const window = new BrowserWindow(createWindowOptions(preload, readWindowBounds(statePath, displays), app.isPackaged, hiddenTestWindow));
    mainWindow = window;
    registerMainWindowAdapters(window);
    registerMainWindowNavigation(window, { packaged: app.isPackaged, rendererUrl, openExternal: (url) => shell.openExternal(url), telemetry });
    registerMainWindowLifecycle(
        window,
        statePath,
        {
            isClosing: () => closing,
            quit: () => quitFrom(window),
            closed: () => {
                if (mainWindow === window)
                    mainWindow = undefined;
            },
        }
    );

    await loadRenderer(window);
    if (!hiddenTestWindow)
        window.show();

    telemetry?.capture({ kind: "app_session_started" });
}


function registerMainWindowAdapters(window: BrowserWindow): void {
    registerDesktopSpelling(
        {
            ipcMain,
            window,
            runtimePath: join(app.getPath("userData"), "runtime-settings.json"),
            preferredLanguages: app.getPreferredSystemLanguages(),
            messages: nativeMessages
        }
    );

    registerDesktopArticleFilesAdapter({ ipcMain, window, dialog, messages: nativeMessages });
    registerDesktopShellAdapter(
        {
            ipcMain,
            window,
            checkForUpdates: () => void updates?.checkNow(),
            quit: () => void quitFrom(window),
        }
    );

}


function registerApplicationAdapters(
    application: ReturnType<typeof createLocalApplication>,
    config: ReturnType<typeof loadServerConfig>,
    cancelStreams: () => void,
    owner: ReturnType<typeof createTelemetryOwner>
) {
    registerDesktopSettingsAdapter(
        {
            ipcMain,
            shell,
            dialog,
            userDataPath: app.getPath("userData"),
            dataDirectory: dirname(config.databasePath),
            createSnapshot: (path) => backup(application.database, path),
            readPersonalWords: () => session.defaultSession.listWordsInSpellCheckerDictionary(),
            telemetry,
            services: application.services,
            messages: nativeMessages,
            chooseDirectory: async () => (await dialog.showOpenDialog({ properties: ["openDirectory", "createDirectory"] })).filePaths[0],
            chooseBackupSnapshot: async (directory) => (await dialog.showOpenDialog(
                {
                    defaultPath: directory,
                    filters: [{ name: "Warplyn backups", extensions: ["sqlite"] }],
                    properties: ["openFile"]
                }
            )).filePaths[0],
            requestCheckpoint: () => mainWindow ? requestDraftCheckpoint(ipcMain, mainWindow.webContents) : Promise.resolve(false),
            closeApplication: async () => {
                backups?.dispose();
                await waitForBackups();
                cancelStreams();
                telemetry?.dispose();
                application.database.close();
                closeApplication = undefined;
            },
            restart: () => {
                app.relaunch();
                app.exit(0);
            },
        }
    );
    registerDesktopTelemetryAdapter(
        {
            ipcMain,
            isAuthorizedSender: (event) => event.sender === mainWindow?.webContents,
            telemetry: owner,
        }
    );
    closeApplication = async () => {
        backups?.dispose();
        await waitForBackups();
        cancelStreams();
        telemetry?.dispose();
        application.database.close();
        closing = true;
    };
}


async function configureDesktopUpdates(
    application: ReturnType<typeof createLocalApplication>,
    config: ReturnType<typeof loadServerConfig>,
    runtimePath: string
) {
    const installedAppImage = await getInstalledAppImage(app.isPackaged).catch(() => undefined);
    const fetchUpdateAsset = createDesktopUpdateFetch();
    const updater = installedAppImage ? createAppImageUpdater(
        installedAppImage,
        join(dirname(config.databasePath), "update-cache"),
        fetchUpdateAsset,
        () => restartAppImage(installedAppImage, app)
    ) : autoUpdater;
    if (supportsReleaseDiscovery())
        updates = createDesktopUpdateCoordinator(
            {
                runtimePath,
                currentVersion: app.getVersion(),
                supported: app.isPackaged && process.arch === "x64",
                platform: supportsNativeUpdates() ? "win32" : "linux",
                appImage: Boolean(installedAppImage)
            },
            {
                fetchReleases: () => fetchUpdateAsset("https://api.github.com/repos/punk-link/warplyn/releases"),
                openExternal: (url) => shell.openExternal(url),
            },
            {
                createSnapshot: (path) => backup(application.database, path),
                dataDirectory: dirname(config.databasePath),
                updater,
                requestCheckpoint: () => mainWindow ? requestDraftCheckpoint(ipcMain, mainWindow.webContents) : Promise.resolve(false),
                closeApplication: async () => {
                    await closeApplication?.();
                },
                telemetry,
            },
            { notify: (state) => mainWindow?.webContents.send(desktopUpdatesEvent, state) },
        );

    registerChildProcessTelemetry(telemetry);
    if (updates)
        registerDesktopUpdatesAdapter({ ipcMain, coordinator: updates });
}


app.setName("Warplyn");

if (!app.commandLine.hasSwitch("user-data-dir"))
    app.setPath("userData", join(app.getPath("appData"), "Warplyn"));

if (supportsNativeUpdates() && squirrelStartup) {
    app.quit();
} else if (!app.requestSingleInstanceLock()) {
    app.quit();
} else {
    app.on("second-instance", focusMainWindow);
    app.whenReady().then(
        async () => {
            if (supportsNativeUpdates())
                app.setAppUserModelId("com.warplyn.desktop");

            const { application, config, runtimePath, telemetry: startupTelemetry } = await openRuntimeApplication(
                (owner) => {
                    telemetry = owner;
                }
            );
            Object.assign(nativeMessages, getElectronMessagesFor((await application.services.settings.getSnapshot()).general.interfaceLocale));
            const cancelStreams = registerElectronIpcApplicationAdapter(
                ipcMain,
                application.services,
                application.editorial,
                undefined,
                (locale) => Object.assign(nativeMessages, getElectronMessagesFor(locale)),
            );
            registerApplicationAdapters(application, config, cancelStreams, startupTelemetry);
            await configureDesktopUpdates(application, config, runtimePath);
            Menu.setApplicationMenu(null);

            await createMainWindow();
            backups = createDesktopBackupScheduler(
                {
                    runtimePath,
                    dataDirectory: dirname(config.databasePath),
                    readPolicy: async () => (await application.services.settings.getSnapshot()).backupPolicy,
                    createSnapshot: (path) => backup(application.database, path),
                    readPersonalWords: () => session.defaultSession.listWordsInSpellCheckerDictionary(),
                    telemetry,
                    notifyFailure: () => mainWindow?.webContents.send("warplyn:automatic-backup-failed"),
                }
            );
            backups.start();
            updates?.schedule();
        }
    ).catch(
        (error: unknown) => handleStartupFailure(error, nativeMessages, telemetry, closeApplication)
    );
}
