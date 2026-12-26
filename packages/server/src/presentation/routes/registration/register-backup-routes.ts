import { backupExportsPath, backupImportsPath, backupsPath, HTTP_METHOD, restoreBackupPath } from "@skladno/shared";
import type { ApplicationServices } from "../../../application/application-services.js";
import type { BackupBundleTransfers } from "../../../contracts/backup-bundle-transfers.js";
import type { DiagnosticsWriter } from "../../../contracts/diagnostics-writer.js";
import { HttpRouter } from "../../http/http-router.js";
import { handleCreateBackupRoute, handleRestoreBackupRoute } from "../settings-route.js";
import {
    beginBackupImportRoute,
    createBackupExportRoute,
    readBackupExportRoute,
    removeBackupTransferRoute,
    restoreBackupImportRoute,
    writeBackupImportRoute,
} from "../backup-bundle-route.js";
import { createRoutePattern, ROUTE_PARAMETER } from "../create-route-pattern.js";

const BACKUP_EXPORT_PATH = createRoutePattern(`${backupExportsPath}/${ROUTE_PARAMETER}`);
const BACKUP_EXPORT_FILE_PATH = createRoutePattern(`${backupExportsPath}/${ROUTE_PARAMETER}/${ROUTE_PARAMETER}`);
const BACKUP_IMPORT_PATH = createRoutePattern(`${backupImportsPath}/${ROUTE_PARAMETER}`);
const BACKUP_IMPORT_FILE_PATH = createRoutePattern(`${backupImportsPath}/${ROUTE_PARAMETER}/${ROUTE_PARAMETER}`);
const BACKUP_IMPORT_RESTORE_PATH = createRoutePattern(`${backupImportsPath}/${ROUTE_PARAMETER}/restore`);


export function registerBackupRoutes(
    router: HttpRouter,
    settings: ApplicationServices["settings"],
    diagnostics: DiagnosticsWriter | undefined,
    restoreBackup: ((snapshot: Uint8Array) => Promise<void>) | undefined,
    backupTransfers: BackupBundleTransfers | undefined,
) {
    router.register(
        HTTP_METHOD.POST,
        backupsPath,
        (_request, response) =>
            handleCreateBackupRoute(response, settings, diagnostics),
    );
    if (restoreBackup)
        router.register(
            HTTP_METHOD.POST,
            restoreBackupPath,
            (request, response) =>
                handleRestoreBackupRoute(request, response, restoreBackup),
        );

    if (backupTransfers) {
        registerBackupExportRoutes(router, backupTransfers);
        registerBackupImportRoutes(router, backupTransfers);
    }
}


function registerBackupExportRoutes(router: HttpRouter, backupTransfers: BackupBundleTransfers): void {
    router.register(
        HTTP_METHOD.POST,
        backupExportsPath,
        (_request, response) =>
            createBackupExportRoute(response, backupTransfers),
    );
    router.register(
        HTTP_METHOD.GET,
        BACKUP_EXPORT_FILE_PATH,
        (_request, response, parameters) =>
            readBackupExportRoute(response, backupTransfers, parameters[0]!, parameters[1]!),
    );
    router.register(
        HTTP_METHOD.DELETE,
        BACKUP_EXPORT_PATH,
        (_request, response, parameters) =>
            removeBackupTransferRoute(response, backupTransfers, parameters[0]!),
    );
}


function registerBackupImportRoutes(router: HttpRouter, backupTransfers: BackupBundleTransfers): void {
    router.register(
        HTTP_METHOD.POST,
        backupImportsPath,
        (request, response) =>
            beginBackupImportRoute(request, response, backupTransfers),
    );
    router.register(
        HTTP_METHOD.PUT,
        BACKUP_IMPORT_FILE_PATH,
        (request, response, parameters) =>
            writeBackupImportRoute(request, response, backupTransfers, parameters[0]!, parameters[1]!),
    );
    router.register(
        HTTP_METHOD.POST,
        BACKUP_IMPORT_RESTORE_PATH,
        (_request, response, parameters) =>
            restoreBackupImportRoute(response, backupTransfers, parameters[0]!),
    );
    router.register(
        HTTP_METHOD.DELETE,
        BACKUP_IMPORT_PATH,
        (_request, response, parameters) =>
            removeBackupTransferRoute(response, backupTransfers, parameters[0]!),
    );
}
