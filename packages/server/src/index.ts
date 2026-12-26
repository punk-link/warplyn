import { loadServerConfig, loadServerEnvironment } from "./infrastructure/configuration/config.js";
import { randomUUID } from "node:crypto";
import { copyFileSync, cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { createLocalDiagnostics } from "./infrastructure/diagnostics/local-diagnostics.js";
import { closeLocalService, listenForLocalService } from "./infrastructure/lifecycle/service-lifecycle.js";
import { createLocalApplication } from "./local-application.js";
import { createLocalService } from "./presentation/server.js";
import { validateDatabaseSnapshot } from "./infrastructure/persistence/database/database.js";
import { restoreConnectionSettings } from "./infrastructure/persistence/backups/backup-connection-settings.js";
import { BackupBundleTransferService } from "./infrastructure/persistence/backups/backup-bundle-transfer-service.js";
import { completeBrowserRestoreRecovery, prepareBrowserRestoreRecovery, recoverPendingBrowserRestore, removeDatabaseFiles
} from "./infrastructure/persistence/recovery/browser-restore-recovery.js";
import type { ServerConfig } from "./contracts/server-config.js";
import type { LocalApplication } from "./local-application.js";

const diagnostics = createLocalDiagnostics();


interface ApplicationRuntime {
    config: ServerConfig;
    application: LocalApplication;
}


function copySkillDirectories(source: string, destination: string): void {
    for (const name of ["skills", "skill-history"]) {
        const path = join(source, name);
        if (existsSync(path))
            cpSync(path, join(destination, name), { recursive: true });
    }
}


function replaceSkillDirectories(source: string, destination: string): void {
    for (const name of ["skills", "skill-history"])
        rmSync(join(destination, name), { recursive: true, force: true });

    copySkillDirectories(source, destination);
}


function createApplicationRuntime(): ApplicationRuntime {
    loadServerEnvironment();
    const config = loadServerConfig();
    recoverPendingBrowserRestore(config.databasePath);

    return { config, application: createLocalApplication(config) };
}


async function prepareRestoreRecovery(runtime: ApplicationRuntime): Promise<void> {
    const recovery = await runtime.application.services.settings.createBackup();
    const recoveryDirectory = mkdtempSync(join(dirname(runtime.config.databasePath), "recovery-"));
    try {
        copyFileSync(recovery.path, join(recoveryDirectory, "database.sqlite"));
        copySkillDirectories(dirname(runtime.config.databasePath), recoveryDirectory);
    } finally {
        await recovery.cleanup();
    }

    prepareBrowserRestoreRecovery(runtime.config.databasePath, recoveryDirectory);
}


async function replaceApplicationDatabase(runtime: ApplicationRuntime, staged: string, bundleDirectory?: string): Promise<void> {
    const { config } = runtime;
    let closed = false;
    let replacementOpened = false;
    try {
        await runtime.application.services.settings.waitForBackups();
        runtime.application.database.close();
        closed = true;
        removeDatabaseFiles(config.databasePath);
        copyFileSync(staged, config.databasePath);
        if (bundleDirectory)
            replaceSkillDirectories(bundleDirectory, dirname(config.databasePath));

        runtime.application = createLocalApplication(config);
        replacementOpened = true;
        validateDatabaseSnapshot(config.databasePath);
        completeBrowserRestoreRecovery(config.databasePath);
    } catch (error) {
        if (closed)
            recoverApplicationDatabase(runtime, replacementOpened);

        throw error;
    }
}


function recoverApplicationDatabase(runtime: ApplicationRuntime, replacementOpened: boolean): void {
    if (replacementOpened)
        runtime.application.database.close();

    recoverPendingBrowserRestore(runtime.config.databasePath);
    runtime.application = createLocalApplication(runtime.config);
}


async function restoreBackup(runtime: ApplicationRuntime, snapshot: Uint8Array, bundleDirectory?: string): Promise<void> {
    const staged = join(dirname(runtime.config.databasePath), `skladno.restore-${randomUUID()}.sqlite`);
    try {
        writeFileSync(staged, snapshot, { mode: 0o600 });
        validateDatabaseSnapshot(staged);
        restoreConnectionSettings(staged, runtime.config.databasePath);
        await prepareRestoreRecovery(runtime);
        await replaceApplicationDatabase(runtime, staged, bundleDirectory);
    } finally {
        rmSync(staged, { force: true });
    }
}


function createRuntimeService(runtime: ApplicationRuntime): ReturnType<typeof createLocalService> {
    const { config, application } = runtime;
    const restore = (snapshot: Uint8Array, bundleDirectory?: string) => restoreBackup(runtime, snapshot, bundleDirectory);
    const backupTransfers = new BackupBundleTransferService(
        dirname(config.databasePath),
        () => runtime.application.services.settings.createBackup(),
        async (directory) => restore(readFileSync(join(directory, "database.sqlite")), directory)
    );

    return createLocalService(config, application.editorial, application.services, diagnostics, () => runtime.application, restore, backupTransfers);
}


function createShutdownHandler(runtime: ApplicationRuntime, service: ReturnType<typeof createLocalService>): (exitCode: number) => Promise<void> {
    let shuttingDown = false;
    return async (exitCode) => {
        if (shuttingDown)
            return;

        shuttingDown = true;
        try {
            await closeLocalService(service);
        } catch (error) {
            if (!(typeof error === "object" && error !== null && "code" in error && error.code === "ERR_SERVER_NOT_RUNNING"))
                diagnostics.write("service.shutdown_failed", {}, error);
        } finally {
            await runtime.application.services.settings.waitForBackups();
            runtime.application.database.close();
            process.exit(exitCode);
        }
    };
}


function registerShutdownSignals(shutdown: (exitCode: number) => Promise<void>): void {
    process.once(
        "SIGINT",
        () => {
            void shutdown(0);
        }
    );
    process.once(
        "SIGTERM",
        () => {
            void shutdown(0);
        }
    );
}


async function listenForRuntimeService(
    runtime: ApplicationRuntime,
    service: ReturnType<typeof createLocalService>,
    shutdown: (exitCode: number) => Promise<void>
): Promise<void> {
    const { config } = runtime;
    try {
        await listenForLocalService(service, config.port, config.host);
        diagnostics.write("service.started", { host: config.host, port: config.port });
    } catch (error) {
        diagnostics.write("service.start_failed", {}, error);
        await shutdown(1);
    }
}


async function start(): Promise<void> {
    try {
        const runtime = createApplicationRuntime();
        const service = createRuntimeService(runtime);
        const shutdown = createShutdownHandler(runtime, service);
        registerShutdownSignals(shutdown);
        await listenForRuntimeService(runtime, service, shutdown);
    } catch (error) {
        diagnostics.write("service.start_failed", {}, error);
        process.exitCode = 1;
    }
}


void start();
