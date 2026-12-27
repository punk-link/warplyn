import { createEditorialPath, createFactCheckResolutionPath, createFactChecksPath, HTTP_METHOD } from "@skladno/shared";
import type { ApplicationServices } from "../../../application/application-services.js";
import type { EditorialService } from "../../../application/editorial/services/editorial-service.js";
import { HttpRouter } from "../../http/http-router.js";
import { handleEditorialRoute } from "../editorial-route.js";
import { listFactChecksRoute, resolveFactCheckRoute } from "../fact-check-route.js";
import { createRoutePattern, ROUTE_PARAMETER } from "../create-route-pattern.js";

const EDITORIAL_PATH = createRoutePattern(createEditorialPath(ROUTE_PARAMETER));
const FACT_CHECKS_PATH = createRoutePattern(createFactChecksPath(ROUTE_PARAMETER));
const FACT_CHECK_RESOLUTION_PATH = createRoutePattern(createFactCheckResolutionPath(ROUTE_PARAMETER, ROUTE_PARAMETER));


export function registerEditorialRoutes(
    router: HttpRouter,
    editorial: EditorialService,
    settings: ApplicationServices["settings"],
    factChecks: ApplicationServices["factChecks"],
) {
    router.register(
        HTTP_METHOD.POST,
        EDITORIAL_PATH,
        (request, response, parameters) =>
            handleEditorialRoute(request, response, parameters[0]!, editorial, settings),
    );
    router.register(
        HTTP_METHOD.GET,
        FACT_CHECKS_PATH,
        (_request, response, parameters) =>
            listFactChecksRoute(response, parameters[0]!, factChecks),
    );
    router.register(
        HTTP_METHOD.PUT,
        FACT_CHECK_RESOLUTION_PATH,
        (request, response, parameters) =>
            resolveFactCheckRoute(request, response, parameters[0]!, parameters[1]!, factChecks),
    );
}
