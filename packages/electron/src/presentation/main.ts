import { dirname, join } from "node:path";
import { app, autoUpdater, BrowserWindow, dialog, ipcMain, Menu, screen, session, shell } from "electron";
import squirrelStartup from "electron-squirrel-startup";
import { createLocalApplication, loadServerConfig, loadServerEnvironment, registerElectronIpcApplicationAdapter, validateDatabaseSnapshot } from "@skladno/server/electron";
import { defaultInterfaceLocale, getElectronMessagesFor, type ElectronMessages } from "@skladno/shared";
import { requestDraftCheckpoint } from "../application/lifecycle/close-coordinator.js";
import { applyPendingRestore } from "../infrastructure/recovery/pending-restore.js";
import { PendingRestoreError } from "../infrastructure/recovery/pending-restore-error.js";
import { createWindowOptions, focusWindow, isExternalWebUrl, isRendererNavigation } from "../infrastructure/window/window-policy.js";
import { readWindowBounds, writeWindowBounds } from "../infrastructure/window/window-state.js";
import { createTelemetryOwner } from "../infrastructure/telemetry/telemetry-owner.js";
import { createTelemetryDelivery, readTelemetryDelivery } from "../infrastructure/telemetry/telemetry-delivery.js";
import { createApplicationFailureEvent } from "./telemetry/application-failure-telemetry.js";
import { getBuiltInSkillRoot } from "./desktop-skill-path.js";
import { getAssistantInstructionRoot } from "./desktop-instruction-path.js";
import { backup } from "node:sqlite";
import { waitForBackups } from "../infrastructure/recovery/backup-lifecycle.js";
import { registerDesktopSettingsAdapter } from "./settings/desktop-settings.js";
import { createDesktopBackupScheduler } from "./settings/desktop-backup-scheduler.js";
import { registerDesktopTelemetryAdapter } from "./telemetry/desktop-telemetry.js";
import { registerDesktopShellAdapter } from "./shell/desktop-shell.js";
import { registerDesktopArticleFilesAdapter } from "./articles/desktop-article-files.js";
import { registerDesktopSpelling } from "./settings/desktop-spelling-settings.js";
import { createDesktopUpdateCoordinator, desktopUpdatesEvent, registerDesktopUpdatesAdapter, supportsNativeUpdates, supportsReleaseDiscovery } from "./updates/desktop-updates.js";
import { createAppImageUpdater, getInstalledAppImage } from "./updates/appimage-updater.js";
import { restartAppImage } from "./updates/restart-appimage.js";
import { createDesktopUpdateFetch } from "./updates/create-desktop-update-fetch.js";


const rendererUrl = "http://127.0.0.1:5173";
const hiddenTestWindow = process.env.WARPLYN_ELECTRON_TEST_HIDDEN === "true";
let mainWindow: BrowserWindow | undefined;
let backups: ReturnType<typeof createDesktopBackupScheduler> | undefined;
let closeApplication: (() => Promise<void>) | undefined;
let closing = false;
const nativeMessages: ElectronMessages = { ...getElectronMessagesFor(defaultInterfaceLocale) };
let updates: ReturnType<typeof createDesktopUpdateCoordinator> | undefined;
let telemetry: ReturnType<typeof createTelemetryOwner> | undefined;


async function loadRenderer(window: BrowserWindow): Promise<void> {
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


async function isRendererDevelopmentServerReady(): Promise<boolean> {
    try {
        return (await fetch(rendererUrl)).ok;
    } catch {
        return false;
    }
}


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

    window.webContents.setWindowOpenHandler(
        ({ url }) => {
            if (isExternalWebUrl(url))
                void shell.openExternal(url);

            return { action: "deny" };
        }
    );

    window.webContents.on(
        "will-navigate",
        (event, url) => {
            if (!app.isPackaged && isRendererNavigation(url, rendererUrl))
                return;

            event.preventDefault();
            if (isExternalWebUrl(url))
                void shell.openExternal(url);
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

    window.on(
        "close",
        (event) => {
            if (closing)
                return;

            event.preventDefault();
            void quitFrom(window);
        }
    );

    window.on(
        "closed",
        () => {
            if (mainWindow === window)
                mainWindow = undefined;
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

    await loadRenderer(window);
    if (!hiddenTestWindow)
        window.show();

    telemetry?.capture({ kind: "app_session_started" });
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

            loadServerEnvironment();
            const config = loadServerConfig();
            const assetPathOptions = { packaged: app.isPackaged, appPath: app.getAppPath(), resourcesPath: process.resourcesPath };
            process.env.WARPLYN_BUILT_IN_SKILLS_DIR = getBuiltInSkillRoot(assetPathOptions);
            process.env.WARPLYN_ASSISTANT_INSTRUCTIONS_DIR = getAssistantInstructionRoot(assetPathOptions);
            const runtimePath = join(app.getPath("userData"), "runtime-settings.json");
            const telemetryDelivery = createTelemetryDelivery(
                {
                    packaged: app.isPackaged,
                    appVersion: app.getVersion(),
                    delivery: app.isPackaged ? readTelemetryDelivery(join(process.resourcesPath, "telemetry.json")) : undefined,
                    queuePath: join(app.getPath("userData"), "telemetry-queue.json"),
                }
            );
            telemetry = createTelemetryOwner({ runtimePath, delivery: telemetryDelivery });
            const pendingRestore = applyPendingRestore({ runtimePath, databasePath: config.databasePath, telemetry, personalDictionary: session.defaultSession });
            let application;
            try {
                application = createLocalApplication(config, telemetry);
                if (pendingRestore) {
                    validateDatabaseSnapshot(config.databasePath);
                    await pendingRestore.complete();
                }
            } catch (error) {
                application?.database.close();
                await pendingRestore?.rollback();
                throw pendingRestore ? new PendingRestoreError(error) : error;
            }

            Object.assign(nativeMessages, getElectronMessagesFor((await application.services.settings.getSnapshot()).general.interfaceLocale));
            const cancelStreams = registerElectronIpcApplicationAdapter(
                ipcMain,
                application.services,
                application.editorial,
                undefined,
                (locale) => Object.assign(nativeMessages, getElectronMessagesFor(locale)),
            );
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
                    telemetry,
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

            app.on(
                "child-process-gone",
                (_event, details) => {
                    const failure = createApplicationFailureEvent("child_process", details.reason);
                    if (failure)
                        telemetry?.capture(failure);
                }
            );
            if (updates)
                registerDesktopUpdatesAdapter({ ipcMain, coordinator: updates });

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
        async (error: unknown) => {
            telemetry?.capture({ kind: "app_failure", source: "startup", failure: error instanceof PendingRestoreError ? "persistence" : "unknown" });
            if (!app.isPackaged)
                console.error("Warplyn startup failed.", error);

            const message = error instanceof PendingRestoreError
                ? nativeMessages["electron.restoreFailed.message"]
                : nativeMessages["electron.startFailed.message"];
            const title = error instanceof PendingRestoreError
                ? nativeMessages["electron.restoreFailed.title"]
                : nativeMessages["electron.startFailed.title"];
            dialog.showErrorBox(title, message);
            await closeApplication?.();
            app.quit();
        }
    );
}
