import type { IncomingMessage, ServerResponse } from "node:http";
import { readFile } from "node:fs/promises";
import { APPLICATION_ERROR, HTTP_STATUS } from "@skladno/shared";

import { ApplicationSettingsService } from "../../application/settings/services/application-settings-service.js";
import type { DiagnosticsWriter } from "../../contracts/diagnostics-writer.js";
import { parseObject, readBinary, readJson, writeJson } from "../transport/json.js";


const backupTimestampPattern = /[:.]/g;


export async function handleSettingsSnapshotRoute(response: ServerResponse, settings: ApplicationSettingsService): Promise<void> {
    writeJson(response, HTTP_STATUS.OK, await settings.getSnapshot());
}


export async function handleGeneralSettingsRoute(request: IncomingMessage, response: ServerResponse, settings: ApplicationSettingsService): Promise<void> {
    writeJson(response, HTTP_STATUS.OK, settings.updateGeneral(parseObject(await readJson(request))));
}


export async function handleBackupPolicyRoute(request: IncomingMessage, response: ServerResponse, settings: ApplicationSettingsService): Promise<void> {
    writeJson(response, HTTP_STATUS.OK, settings.updateBackupPolicy(parseObject(await readJson(request))));
}


export async function handleCreateBackupRoute(response: ServerResponse, settings: ApplicationSettingsService, diagnostics?: DiagnosticsWriter): Promise<void> {
    let backup: Awaited<ReturnType<ApplicationSettingsService["createBackup"]>> | undefined;
    try {
        backup = await settings.createBackup();
        response.writeHead(
            HTTP_STATUS.CREATED,
            {
                "content-type": "application/vnd.sqlite3",
                "content-disposition": `attachment; filename="skladno-backup-${backup.createdAt.replaceAll(backupTimestampPattern, "-")}.sqlite"`,
            }
        );
        response.end(await readFile(backup.path));
    } catch (error) {
        diagnostics?.write("backup.failed", { status: HTTP_STATUS.INTERNAL_SERVER_ERROR }, error);
        writeJson(response, HTTP_STATUS.INTERNAL_SERVER_ERROR, { error: { code: APPLICATION_ERROR.EDITORIAL_REQUEST_FAILED } });
    } finally {
        await backup?.cleanup();
    }
}


export async function handleRestoreBackupRoute(request: IncomingMessage, response: ServerResponse, restore: (snapshot: Uint8Array) => Promise<void>): Promise<void> {
    await restore(await readBinary(request));
    response.writeHead(HTTP_STATUS.NO_CONTENT);
    response.end();
}


export async function handleKeyBindingsRoute(request: IncomingMessage, response: ServerResponse, settings: ApplicationSettingsService): Promise<void> {
    writeJson(response, HTTP_STATUS.OK, settings.updateKeyBindingOverrides(parseObject(await readJson(request))));
}


export async function handleModelPreferencesRoute(request: IncomingMessage, response: ServerResponse, settings: ApplicationSettingsService): Promise<void> {
    writeJson(response, HTTP_STATUS.OK, settings.updateModelPreferences(parseObject(await readJson(request))));
}


export async function handleAppModelRoute(request: IncomingMessage, response: ServerResponse, settings: ApplicationSettingsService): Promise<void> {
    writeJson(response, HTTP_STATUS.OK, settings.updateAppModel(await readJson(request)));
}


export async function handleModelExecutionPolicyRoute(request: IncomingMessage, response: ServerResponse, settings: ApplicationSettingsService): Promise<void> {
    writeJson(response, HTTP_STATUS.OK, settings.updateModelExecutionPolicy(parseObject(await readJson(request))));
}


export async function handleCreateAiConnectionRoute(request: IncomingMessage, response: ServerResponse, settings: ApplicationSettingsService): Promise<void> {
    writeJson(response, HTTP_STATUS.CREATED, settings.createAiConnection(parseObject(await readJson(request))));
}


export async function handleSetAiConnectionActiveRoute(request: IncomingMessage, response: ServerResponse, connectionId: string, settings: ApplicationSettingsService): Promise<void> {
    const value = parseObject(await readJson(request));
    writeJson(response, HTTP_STATUS.OK, settings.setAiConnectionActive(connectionId, value.active === true));
}


export async function handleTestAiConnectionRoute(response: ServerResponse, connectionId: string, settings: ApplicationSettingsService): Promise<void> {
    writeJson(response, HTTP_STATUS.OK, await settings.testAiConnection(connectionId));
}


export async function handleUpdateAiConnectionRoute(request: IncomingMessage, response: ServerResponse, connectionId: string, settings: ApplicationSettingsService): Promise<void> {
    writeJson(response, HTTP_STATUS.OK, settings.updateAiConnection(connectionId, parseObject(await readJson(request))));
}


export function handleDeleteAiConnectionRoute(response: ServerResponse, connectionId: string, settings: ApplicationSettingsService): void {
    settings.deleteAiConnection(connectionId);
    response.writeHead(HTTP_STATUS.NO_CONTENT);
    response.end();
}


export async function handleAiModelsRoute(response: ServerResponse, settings: ApplicationSettingsService): Promise<void> {
    writeJson(response, HTTP_STATUS.OK, await settings.listAiModels());
}
