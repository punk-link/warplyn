import { mkdir, rename, rm, stat } from "node:fs/promises";
import { join } from "node:path";
import { runBackup } from "../../infrastructure/recovery/backup-lifecycle.js";
import { beginTimedTelemetryCapture, type DesktopUpdateState, type TelemetryCaptureSource } from "@skladno/shared";
import { readRuntimeSettings, updateRuntimeSettings, writeRuntimeSettings, type RuntimeSettings } from "../../infrastructure/runtime/runtime-settings.js";
import { getAvailableUpdateState, getNewestCompatibleRelease, updatePreferences, type Release } from "./desktop-update-releases.js";

const releasesUrl = "https://api.github.com/repos/punk-link/warplyn/releases";
const releasesDownloadUrl = "https://github.com/punk-link/warplyn/releases/download";
const recoveryGuideUrl = "https://warplyn.com/docs/update-recovery.html";
const automaticUpdateCheckInitialDelay = 5_000;
const automaticUpdateCheckInterval = 86_400_000;


interface NativeUpdater {
    setFeedURL(options: { url: string }): void;
    checkForUpdates(): void;
    quitAndInstall(): void | Promise<void>;
    prepareApply?(): Promise<void>;
    cancelDownload?(): void;
    restoreDownloaded?(url: string): Promise<boolean>;
    on(event: "update-downloaded" | "error", listener: () => void): void;
}


interface DesktopUpdateRuntime {
    runtimePath: string;
    currentVersion: string;
    supported: boolean;
    platform: "linux" | "win32";
    appImage?: boolean;
}


interface DesktopUpdateReleaseSource {
    fetchReleases?: () => Promise<Response>;
    openExternal(url: string): Promise<void>;
}


interface DesktopUpdateExecution {
    createSnapshot(path: string): Promise<unknown>;
    dataDirectory: string;
    updater: NativeUpdater;
    requestCheckpoint(): Promise<boolean>;
    closeApplication(): void | Promise<void>;
    telemetry?: TelemetryCaptureSource;
}


interface DesktopUpdatePresentation {
    notify(state: DesktopUpdateState): void;
    scheduleTimeout?: (callback: () => void | Promise<void>, delay: number) => unknown;
}


async function createUpdateSnapshot(createSnapshot: (path: string) => Promise<unknown>, directory: string, priorVersion: string, telemetry?: TelemetryCaptureSource): Promise<string> {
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


export function createDesktopUpdateCoordinator(runtime: DesktopUpdateRuntime, source: DesktopUpdateReleaseSource, execution: DesktopUpdateExecution, presentation: DesktopUpdatePresentation) {
    const { runtimePath, currentVersion, supported, platform, appImage = false } = runtime;
    const { fetchReleases = () => fetch(releasesUrl), openExternal } = source;
    const { createSnapshot, dataDirectory, updater, requestCheckpoint, closeApplication, telemetry } = execution;
    const { notify, scheduleTimeout = setTimeout } = presentation;
    let release: Release | undefined;
    let applying = false;
    let state: DesktopUpdateState = withRecoveryGuidance(getInitialUpdateState());


    function withRecoveryGuidance(next: DesktopUpdateState): DesktopUpdateState {
        return { ...next, recoveryAvailable: platform === "win32" || appImage, installsOnNextLaunch: platform === "win32" };
    }


    function readCurrentRuntimeSettings(): RuntimeSettings {
        return readRuntimeSettings(runtimePath);
    }


    function getInitialUpdateState(): DesktopUpdateState {
        const runtime = readCurrentRuntimeSettings();
        if (!supported)
            return { kind: "unsupported", currentVersion, ...updatePreferences(runtime, currentVersion) };

        return {
            kind: "current",
            currentVersion,
            ...(runtime.lastUpdateCheckAt ? { lastCheckedAt: runtime.lastUpdateCheckAt } : {}),
            ...updatePreferences(runtime, currentVersion)
        };
    }


    function setState(next: DesktopUpdateState): DesktopUpdateState {
        state = withRecoveryGuidance(next);
        notify(state);
        return state;
    }


    async function checkNow(): Promise<DesktopUpdateState> {
        if (state.kind === "unsupported" || state.kind === "checking" || state.kind === "downloading" || state.kind === "ready")
            return state;

        const runtime = readCurrentRuntimeSettings();
        if (runtime.updateNetworkAccess !== true)
            return setState(
                {
                    kind: "current",
                    currentVersion,
                    ...(runtime.lastUpdateCheckAt ? { lastCheckedAt: runtime.lastUpdateCheckAt } : {}),
                    ...updatePreferences(runtime, currentVersion)
                }
            );

        setState(
            {
                kind: "checking",
                currentVersion,
                ...(runtime.lastUpdateCheckAt ? { lastCheckedAt: runtime.lastUpdateCheckAt } : {}),
                ...updatePreferences(runtime, currentVersion)
            }
        );

        try {
            return await discoverUpdate(runtime);
        } catch {
            return setState(
                {
                    kind: "failed",
                    currentVersion,
                    error: "discovery_failed",
                    ...(runtime.lastUpdateCheckAt ? { lastCheckedAt: runtime.lastUpdateCheckAt } : {}),
                    ...updatePreferences(runtime, currentVersion)
                }
            );
        }
    }


    async function discoverUpdate(runtime: RuntimeSettings): Promise<DesktopUpdateState> {
        const response = await fetchReleases();
        const payload: unknown = await response.json();
        if (!response.ok || !Array.isArray(payload))
            throw new Error("Release discovery failed.");

        release = getNewestCompatibleRelease(payload, currentVersion, runtime, platform, appImage);
        const nextRuntime = updateRuntimeSettings(runtimePath, (current) => ({ ...current, lastUpdateCheckAt: new Date().toISOString() }));
        if (release && appImage && await updater.restoreDownloaded?.(`${releasesDownloadUrl}/${release.tag_name}`)) {
            const available = getAvailableUpdateState(release, currentVersion, nextRuntime, true);
            if (available.kind === "available")
                return setState({ ...available, kind: "ready" });
        }

        return release
            ? setState(getAvailableUpdateState(release, currentVersion, nextRuntime, platform === "win32" || appImage))
            : setState({ kind: "current", currentVersion, lastCheckedAt: nextRuntime.lastUpdateCheckAt, ...updatePreferences(nextRuntime, currentVersion) });
    }


    updater.on(
        "update-downloaded",
        () => {
            if (state.kind === "downloading") {
                const runtime = { ...readCurrentRuntimeSettings(), stagedUpdateVersion: state.version };
                writeRuntimeSettings(runtimePath, runtime);
                setState({ ...state, kind: "ready" });
            }
        }
    );
    updater.on(
        "error",
        () => {
            if (state.kind !== "downloading" && state.kind !== "ready")
                return;

            const runtime = readCurrentRuntimeSettings();
            setState(
                {
                    kind: "failed",
                    currentVersion,
                    error: state.kind === "downloading" ? "download_failed" : "apply_failed",
                    ...(runtime.lastUpdateCheckAt ? { lastCheckedAt: runtime.lastUpdateCheckAt } : {}),
                    ...updatePreferences(runtime, currentVersion)
                }
            );
        }
    );

    return {
        getState: () => state,
        setNetworkAccess(enabled: boolean) {
            if (!enabled)
                updater.cancelDownload?.();

            const runtime = { ...readCurrentRuntimeSettings(), updateNetworkAccess: enabled };
            writeRuntimeSettings(runtimePath, runtime);
            if (state.kind === "unsupported")
                return setState({ ...state, networkAccess: enabled });

            return setState(
                {
                    kind: "current",
                    currentVersion,
                    ...(runtime.lastUpdateCheckAt ? { lastCheckedAt: runtime.lastUpdateCheckAt } : {}),
                    ...updatePreferences(runtime, currentVersion)
                }
            );
        },
        setAutomaticChecks(enabled: boolean) {
            const runtime = { ...readCurrentRuntimeSettings(), automaticUpdateChecks: enabled };
            writeRuntimeSettings(runtimePath, runtime);
            if (state.kind === "unsupported")
                return setState({ ...state, automaticChecks: enabled });

            return setState({ ...state, automaticChecks: enabled });
        },
        setIncludePrereleases(enabled: boolean) {
            const runtime = { ...readCurrentRuntimeSettings(), includePrereleaseUpdates: enabled };
            writeRuntimeSettings(runtimePath, runtime);
            if (enabled || !release?.prerelease || state.kind !== "available")
                return setState({ ...state, includePrereleases: enabled });

            release = undefined;

            return setState(
                {
                    kind: "current",
                    currentVersion,
                    ...(runtime.lastUpdateCheckAt ? { lastCheckedAt: runtime.lastUpdateCheckAt } : {}),
                    ...updatePreferences(runtime, currentVersion)
                }
            );
        },
        checkNow,
        download(): DesktopUpdateState {
            if (!release || state.kind !== "available" || !state.downloadable || readCurrentRuntimeSettings().updateNetworkAccess !== true)
                return state;

            const downloading = { ...state, kind: "downloading" as const };
            setState(downloading);
            updater.setFeedURL({ url: `${releasesDownloadUrl}/${release.tag_name}` });
            updater.checkForUpdates();

            return downloading;
        },
        async restartAndUpdate(): Promise<boolean> {
            if (state.kind !== "ready" || applying)
                return false;

            applying = true;
            try {
                if (!await requestCheckpoint())
                    return false;

                const snapshot = await runBackup(() => createUpdateSnapshot(createSnapshot, join(dataDirectory, "update-recovery"), currentVersion, telemetry));

                await updater.prepareApply?.();
                writeRuntimeSettings(runtimePath, { ...readCurrentRuntimeSettings(), priorVersion: currentVersion, recoverySnapshotPath: snapshot, startupSuccess: false });
                await closeApplication();
                await updater.quitAndInstall();

                return true;
            } catch {
                setState({ kind: "failed", currentVersion, error: "apply_failed", ...updatePreferences(readCurrentRuntimeSettings(), currentVersion) });
                return false;
            } finally {
                applying = false;
            }
        },
        openReleaseNotes: () => state.kind === "available" || state.kind === "downloading" || state.kind === "ready" ? openExternal(state.releaseNotesUrl) : Promise.resolve(),
        openRecoveryGuide: () => platform === "win32" || appImage ? openExternal(recoveryGuideUrl) : Promise.resolve(),
        schedule() {
            async function runAutomaticUpdateCheck(): Promise<void> {
                const runtime = readCurrentRuntimeSettings();
                if (state.kind === "unsupported" || runtime.updateNetworkAccess !== true || runtime.automaticUpdateChecks === false)
                    return;

                await checkNow();
                scheduleTimeout(runAutomaticUpdateCheck, automaticUpdateCheckInterval);
            }


            scheduleTimeout(runAutomaticUpdateCheck, automaticUpdateCheckInitialDelay);
        },
        markStartupSuccessful() {
            const runtime = readCurrentRuntimeSettings();
            if (runtime.startupSuccess === false)
                writeRuntimeSettings(runtimePath, { ...runtime, startupSuccess: true });
        },
    };
}
