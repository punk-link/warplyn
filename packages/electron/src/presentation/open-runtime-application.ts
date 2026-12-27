import { createLocalApplication, loadServerConfig, loadServerEnvironment, validateDatabaseSnapshot } from "@skladno/server/electron";
import { app, session } from "electron";
import { join } from "node:path";
import { PendingRestoreError } from "../infrastructure/recovery/errors/pending-restore-error.js";
import { applyPendingRestore } from "../infrastructure/recovery/restoration/pending-restore.js";
import { createTelemetryDelivery, readTelemetryDelivery } from "../infrastructure/telemetry/delivery/create-telemetry-delivery.js";
import { createTelemetryOwner } from "../infrastructure/telemetry/telemetry-owner.js";
import { getAssistantInstructionRoot } from "./desktop-instruction-path.js";
import { getBuiltInSkillRoot } from "./desktop-skill-path.js";


export async function openRuntimeApplication(onTelemetryCreated: (owner: ReturnType<typeof createTelemetryOwner>) => void) {
    loadServerEnvironment();
    const config = loadServerConfig();
    configureRuntimeAssets();
    const runtimePath = join(app.getPath("userData"), "runtime-settings.json");
    const telemetry = createRuntimeTelemetry(runtimePath);
    onTelemetryCreated(telemetry);
    const pendingRestore = applyPendingRestore({ runtimePath, databasePath: config.databasePath, telemetry, personalDictionary: session.defaultSession });
    const application = await openRestoredApplication(config, telemetry, pendingRestore);

    return { application, config, runtimePath, telemetry };
}


function configureRuntimeAssets(): void {
    const assetPathOptions = { packaged: app.isPackaged, appPath: app.getAppPath(), resourcesPath: process.resourcesPath };
    process.env.WARPLYN_BUILT_IN_SKILLS_DIR = getBuiltInSkillRoot(assetPathOptions);
    process.env.WARPLYN_ASSISTANT_INSTRUCTIONS_DIR = getAssistantInstructionRoot(assetPathOptions);
}


function createRuntimeTelemetry(runtimePath: string) {
    const telemetryDelivery = createTelemetryDelivery(
        {
            packaged: app.isPackaged,
            appVersion: app.getVersion(),
            delivery: app.isPackaged ? readTelemetryDelivery(join(process.resourcesPath, "telemetry.json")) : undefined,
            queuePath: join(app.getPath("userData"), "telemetry-queue.json"),
        }
    );
    return createTelemetryOwner({ runtimePath, delivery: telemetryDelivery });
}


async function openRestoredApplication(
    config: ReturnType<typeof loadServerConfig>,
    telemetry: ReturnType<typeof createTelemetryOwner>,
    pendingRestore: ReturnType<typeof applyPendingRestore>,
) {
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

    return application;
}
