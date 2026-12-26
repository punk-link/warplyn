import { applicationSettingsPath, HTTP_METHOD } from "@skladno/shared";
import type { ApplicationServices } from "../../../application/application-services.js";
import { HttpRouter } from "../../http/http-router.js";
import { handleBackupPolicyRoute, handleGeneralSettingsRoute, handleSettingsSnapshotRoute } from "../settings-route.js";


export function registerGeneralSettingsRoutes(router: HttpRouter, settings: ApplicationServices["settings"]) {
    router.register(
        HTTP_METHOD.GET,
        applicationSettingsPath,
        (_request, response) =>
            handleSettingsSnapshotRoute(response, settings),
    );
    router.register(
        HTTP_METHOD.PUT,
        `${applicationSettingsPath}/general`,
        (request, response) =>
            handleGeneralSettingsRoute(request, response, settings),
    );
    router.register(
        HTTP_METHOD.PUT,
        `${applicationSettingsPath}/backup-policy`,
        (request, response) =>
            handleBackupPolicyRoute(request, response, settings),
    );
}
