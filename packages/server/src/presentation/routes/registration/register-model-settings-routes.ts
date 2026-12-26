import {
    aiAppModelPath,
    aiConnectionsPath,
    aiModelPreferencesPath,
    aiModelExecutionPolicyPath,
    aiModelsPath,
    HTTP_METHOD,
} from "@skladno/shared";
import type { ApplicationServices } from "../../../application/application-services.js";
import { HttpRouter } from "../../http/http-router.js";
import {
    handleAiModelsRoute,
    handleAppModelRoute,
    handleCreateAiConnectionRoute,
    handleDeleteAiConnectionRoute,
    handleModelExecutionPolicyRoute,
    handleModelPreferencesRoute,
    handleSetAiConnectionActiveRoute,
    handleTestAiConnectionRoute,
    handleUpdateAiConnectionRoute,
} from "../settings-route.js";
import { createRoutePattern, ROUTE_PARAMETER } from "../create-route-pattern.js";

const AI_CONNECTION_PATH = createRoutePattern(`${aiConnectionsPath}/${ROUTE_PARAMETER}`);
const ACTIVE_AI_CONNECTION_PATH = createRoutePattern(`${aiConnectionsPath}/${ROUTE_PARAMETER}/active`);
const TEST_AI_CONNECTION_PATH = createRoutePattern(`${aiConnectionsPath}/${ROUTE_PARAMETER}/test`);


export function registerModelSettingsRoutes(router: HttpRouter, settings: ApplicationServices["settings"]) {
    registerModelPolicyRoutes(router, settings);
    registerAiConnectionRoutes(router, settings);
}


function registerModelPolicyRoutes(router: HttpRouter, settings: ApplicationServices["settings"]) {
    router.register(
        HTTP_METHOD.PUT,
        aiModelPreferencesPath,
        (request, response) =>
            handleModelPreferencesRoute(request, response, settings),
    );
    router.register(
        HTTP_METHOD.PUT,
        aiModelExecutionPolicyPath,
        (request, response) =>
            handleModelExecutionPolicyRoute(request, response, settings),
    );
    router.register(
        HTTP_METHOD.PUT,
        aiAppModelPath,
        (request, response) =>
            handleAppModelRoute(request, response, settings),
    );
}


function registerAiConnectionRoutes(router: HttpRouter, settings: ApplicationServices["settings"]) {
    router.register(
        HTTP_METHOD.POST,
        aiConnectionsPath,
        (request, response) =>
            handleCreateAiConnectionRoute(request, response, settings),
    );
    router.register(
        HTTP_METHOD.PUT,
        ACTIVE_AI_CONNECTION_PATH,
        (request, response, parameters) =>
            handleSetAiConnectionActiveRoute(request, response, parameters[0]!, settings),
    );
    router.register(
        HTTP_METHOD.POST,
        TEST_AI_CONNECTION_PATH,
        (_request, response, parameters) =>
            handleTestAiConnectionRoute(response, parameters[0]!, settings),
    );
    router.register(
        HTTP_METHOD.PUT,
        AI_CONNECTION_PATH,
        (request, response, parameters) =>
            handleUpdateAiConnectionRoute(request, response, parameters[0]!, settings),
    );
    router.register(
        HTTP_METHOD.DELETE,
        AI_CONNECTION_PATH,
        (_request, response, parameters) =>
            handleDeleteAiConnectionRoute(response, parameters[0]!, settings),
    );
    router.register(HTTP_METHOD.POST, aiModelsPath, (_request, response) => handleAiModelsRoute(response, settings));
}
