import { createArticleStyleRulesPath, HTTP_METHOD, styleCorpusPath, styleCorpusRebuildPath } from "@skladno/shared";
import type { ApplicationServices } from "../../../application/application-services.js";
import { HttpRouter } from "../../http/http-router.js";
import {
    deleteStyleCorpusItemRoute,
    getArticleStyleRulesRoute,
    rebuildStyleCorpusRoute,
    setArticleStyleRulesRoute,
    updateStyleCorpusItemRoute,
} from "../style-corpus-route.js";
import { createRoutePattern, ROUTE_PARAMETER } from "../create-route-pattern.js";

const STYLE_CORPUS_ITEM_PATH = createRoutePattern(`${styleCorpusPath}/${ROUTE_PARAMETER}`);
const ARTICLE_STYLE_RULES_PATH = createRoutePattern(createArticleStyleRulesPath(ROUTE_PARAMETER));


export function registerStyleMaintenanceRoutes(router: HttpRouter, styleCorpus: ApplicationServices["styleCorpus"]) {
    router.register(
        HTTP_METHOD.POST,
        styleCorpusRebuildPath,
        (_request, response) =>
            rebuildStyleCorpusRoute(response, styleCorpus),
    );
    router.register(
        HTTP_METHOD.PUT,
        STYLE_CORPUS_ITEM_PATH,
        (request, response, parameters) =>
            updateStyleCorpusItemRoute(request, response, parameters[0]!, styleCorpus),
    );
    router.register(
        HTTP_METHOD.DELETE,
        STYLE_CORPUS_ITEM_PATH,
        (_request, response, parameters) =>
            deleteStyleCorpusItemRoute(response, parameters[0]!, styleCorpus),
    );
    router.register(
        HTTP_METHOD.GET,
        ARTICLE_STYLE_RULES_PATH,
        (_request, response, parameters) =>
            getArticleStyleRulesRoute(response, parameters[0]!, styleCorpus),
    );
    router.register(
        HTTP_METHOD.PUT,
        ARTICLE_STYLE_RULES_PATH,
        (request, response, parameters) =>
            setArticleStyleRulesRoute(request, response, parameters[0]!, styleCorpus),
    );
}
