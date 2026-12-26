import {
    createArticleStyleCorpusSnapshotPath,
    HTTP_METHOD,
    styleCorpusPath,
    styleCorpusRulesPath,
} from "@skladno/shared";
import type { ApplicationServices } from "../../../application/application-services.js";
import { createArticleTypographyReviewPath } from "@skladno/shared";
import { writeJson } from "../../transport/json.js";
import { HTTP_STATUS } from "@skladno/shared";
import { HttpRouter } from "../../http/http-router.js";
import {
    addArticleRevisionStyleCorpusItemRoute,
    createStyleCorpusItemRoute,
    handleStyleCorpusRoute,
    updateStyleCorpusRulesRoute,
} from "../style-corpus-route.js";
import { createRoutePattern, ROUTE_PARAMETER } from "../create-route-pattern.js";

const ARTICLE_STYLE_CORPUS_SNAPSHOT_PATH = createRoutePattern(
    createArticleStyleCorpusSnapshotPath(ROUTE_PARAMETER, ROUTE_PARAMETER),
);


export function registerStyleCollectionRoutes(router: HttpRouter, styleCorpus: ApplicationServices["styleCorpus"]) {
    router.register(
        HTTP_METHOD.GET,
        styleCorpusPath,
        (_request, response) =>
            handleStyleCorpusRoute(response, styleCorpus),
    );
    router.register(
        HTTP_METHOD.GET,
        createRoutePattern(createArticleTypographyReviewPath(ROUTE_PARAMETER)),
        (_request, response, parameters) =>
            writeJson(response, HTTP_STATUS.OK, styleCorpus.getTypographyReview(parameters[0]!) ?? null),
    );
    router.register(
        HTTP_METHOD.POST,
        ARTICLE_STYLE_CORPUS_SNAPSHOT_PATH,
        (_request, response, parameters) =>
            addArticleRevisionStyleCorpusItemRoute(response, parameters[0]!, parameters[1]!, styleCorpus),
    );
    router.register(
        HTTP_METHOD.POST,
        styleCorpusPath,
        (request, response) =>
            createStyleCorpusItemRoute(request, response, styleCorpus),
    );
    router.register(
        HTTP_METHOD.PUT,
        styleCorpusRulesPath,
        (request, response) =>
            updateStyleCorpusRulesRoute(request, response, styleCorpus),
    );
}
