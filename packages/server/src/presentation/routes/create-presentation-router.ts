import { HTTP_METHOD, healthPath, keyBindingsPath, publishSettingsPath } from "@skladno/shared";
import type { ApplicationServices } from "../../application/application-services.js";
import type { EditorialService } from "../../application/editorial/services/editorial-service.js";
import type { BackupBundleTransfers } from "../../contracts/backup-bundle-transfers.js";
import type { DiagnosticsWriter } from "../../contracts/diagnostics-writer.js";
import { HttpRouter } from "../http/http-router.js";
import { handleHealthRoute } from "./health-route.js";
import { handlePublishSettingsRoute, updatePublishSettingsRoute } from "./publish-settings-route.js";
import { handleKeyBindingsRoute } from "./settings-route.js";
import { registerArticleHistoryReadRoutes } from "./article-history-read-routes.js";
import { registerSkillRoutes } from "./registration/register-skill-routes.js";
import { registerAssistantRoutes } from "./registration/register-assistant-routes.js";
import { registerEditorialRoutes } from "./registration/register-editorial-routes.js";
import { registerStyleCollectionRoutes } from "./registration/register-style-collection-routes.js";
import { registerTypographyRoutes } from "./registration/register-typography-routes.js";
import { registerStyleMaintenanceRoutes } from "./registration/register-style-maintenance-routes.js";
import { registerGeneralSettingsRoutes } from "./registration/register-general-settings-routes.js";
import { registerBackupRoutes } from "./registration/register-backup-routes.js";
import { registerModelSettingsRoutes } from "./registration/register-model-settings-routes.js";
import { registerArticleMutationRoutes } from "./registration/register-article-mutation-routes.js";


export function createPresentationRouter(
    editorial: EditorialService,
    services: ApplicationServices,
    diagnostics?: DiagnosticsWriter,
    restoreBackup?: (snapshot: Uint8Array) => Promise<void>,
    backupTransfers?: BackupBundleTransfers,
): HttpRouter {
    const router = new HttpRouter();
    registerArticleHistoryReadRoutes(router, services.articles, services.assistant);

    router.register(HTTP_METHOD.GET, healthPath, (_request, response) => handleHealthRoute(response));
    registerSkillRoutes(router, services.skills, services.skillRecovery);
    registerAssistantRoutes(router, services.assistant, diagnostics);
    registerEditorialRoutes(router, editorial, services.settings, services.factChecks);
    registerStyleCollectionRoutes(router, services.styleCorpus);
    registerTypographyRoutes(router, services.styleCorpus);
    registerStyleMaintenanceRoutes(router, services.styleCorpus);
    registerGeneralSettingsRoutes(router, services.settings);
    registerBackupRoutes(router, services.settings, diagnostics, restoreBackup, backupTransfers);

    router.register(
        HTTP_METHOD.PUT,
        keyBindingsPath,
        (request, response) =>
            handleKeyBindingsRoute(request, response, services.settings),
    );
    registerModelSettingsRoutes(router, services.settings);
    router.register(
        HTTP_METHOD.GET,
        publishSettingsPath,
        (_request, response) =>
            handlePublishSettingsRoute(response, services.publishing),
    );
    router.register(
        HTTP_METHOD.PUT,
        publishSettingsPath,
        (request, response) =>
            updatePublishSettingsRoute(request, response, services.publishing),
    );
    registerArticleMutationRoutes(router, services.articles, services.proposalSummaries);

    return router;
}
