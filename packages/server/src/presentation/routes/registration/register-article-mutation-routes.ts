import {
    acceptProposalPath,
    createArticleArchivePath,
    createArticleDraftPath,
    createArticlePinPath,
    createArticleRevisionsPath,
    articlesPath,
    HTTP_METHOD,
    pinnedArticleOrderPath,
    createProposalSummariesPath,
    restoreRevisionPath,
} from "@skladno/shared";
import type { ApplicationServices } from "../../../application/application-services.js";
import { HttpRouter } from "../../http/http-router.js";
import {
    acceptProposalRoute,
    createArticleRoute,
    deleteArticleRoute,
    discardDraftRoute,
    listArticlesRoute,
    listRevisionsRoute,
    reorderPinnedArticlesRoute,
    restoreRevisionRoute,
    saveDraftRoute,
    saveRevisionRoute,
    setArticleArchivedRoute,
    setArticlePinnedRoute,
    updateArticleRoute,
} from "../articles-route.js";
import { articleAlternativesRoute } from "../articles-route.js";
import { summarizeProposalRoute } from "../proposal-summary-route.js";
import { createRoutePattern, ROUTE_PARAMETER } from "../create-route-pattern.js";

const ARTICLE_PATH = createRoutePattern(`${articlesPath}/${ROUTE_PARAMETER}`);
const ARTICLE_ARCHIVE_PATH = createRoutePattern(createArticleArchivePath(ROUTE_PARAMETER));
const ARTICLE_PIN_PATH = createRoutePattern(createArticlePinPath(ROUTE_PARAMETER));
const ARTICLE_DRAFT_PATH = createRoutePattern(createArticleDraftPath(ROUTE_PARAMETER));
const ARTICLE_REVISIONS_PATH = createRoutePattern(createArticleRevisionsPath(ROUTE_PARAMETER));
const ARTICLE_PROPOSAL_ACCEPTANCES_PATH = createRoutePattern(acceptProposalPath(ROUTE_PARAMETER));
const ARTICLE_PROPOSAL_SUMMARIES_PATH = createRoutePattern(createProposalSummariesPath(ROUTE_PARAMETER));
const ARTICLE_RESTORATION_PATH = createRoutePattern(restoreRevisionPath(ROUTE_PARAMETER, ROUTE_PARAMETER));


export function registerArticleMutationRoutes(
    router: HttpRouter,
    articles: ApplicationServices["articles"],
    proposalSummaries: ApplicationServices["proposalSummaries"],
) {
    registerArticleCollectionRoutes(router, articles);
    registerArticleManagementRoutes(router, articles);
    registerArticleDraftRoutes(router, articles);
    registerArticleRevisionRoutes(router, articles, proposalSummaries);
}


function registerArticleCollectionRoutes(router: HttpRouter, articles: ApplicationServices["articles"]) {
    router.register(HTTP_METHOD.GET, articlesPath, (_request, response) => listArticlesRoute(response, articles));
    router.register(
        HTTP_METHOD.POST,
        articlesPath,
        (request, response) =>
            createArticleRoute(request, response, articles),
    );
    router.register(
        HTTP_METHOD.PUT,
        pinnedArticleOrderPath,
        (request, response) =>
            reorderPinnedArticlesRoute(request, response, articles),
    );
}


function registerArticleManagementRoutes(router: HttpRouter, articles: ApplicationServices["articles"]) {
    router.register(
        HTTP_METHOD.PUT,
        ARTICLE_ARCHIVE_PATH,
        (request, response, parameters) =>
            setArticleArchivedRoute(request, response, parameters[0]!, articles),
    );
    router.register(
        HTTP_METHOD.PUT,
        ARTICLE_PIN_PATH,
        (request, response, parameters) =>
            setArticlePinnedRoute(request, response, parameters[0]!, articles),
    );
    router.register(
        HTTP_METHOD.PATCH,
        ARTICLE_PATH,
        (request, response, parameters) =>
            updateArticleRoute(request, response, parameters[0]!, articles),
    );
    router.register(
        HTTP_METHOD.POST,
        createRoutePattern(`${articlesPath}/${ROUTE_PARAMETER}/alternatives`),
        (request, response, parameters) => articleAlternativesRoute(request, response, parameters[0]!, articles),
    );
    router.register(
        HTTP_METHOD.DELETE,
        ARTICLE_PATH,
        (_request, response, parameters) =>
            deleteArticleRoute(response, parameters[0]!, articles),
    );
}


function registerArticleDraftRoutes(router: HttpRouter, articles: ApplicationServices["articles"]) {
    router.register(
        HTTP_METHOD.PUT,
        ARTICLE_DRAFT_PATH,
        (request, response, parameters) =>
            saveDraftRoute(request, response, parameters[0]!, articles),
    );
    router.register(
        HTTP_METHOD.DELETE,
        ARTICLE_DRAFT_PATH,
        (request, response, parameters) =>
            discardDraftRoute(request, response, parameters[0]!, articles),
    );
}


function registerArticleRevisionRoutes(
    router: HttpRouter,
    articles: ApplicationServices["articles"],
    proposalSummaries: ApplicationServices["proposalSummaries"],
) {
    router.register(
        HTTP_METHOD.POST,
        ARTICLE_REVISIONS_PATH,
        (request, response, parameters) =>
            saveRevisionRoute(request, response, parameters[0]!, articles),
    );
    router.register(
        HTTP_METHOD.GET,
        ARTICLE_REVISIONS_PATH,
        (_request, response, parameters) =>
            listRevisionsRoute(response, parameters[0]!, articles),
    );
    router.register(
        HTTP_METHOD.POST,
        ARTICLE_PROPOSAL_ACCEPTANCES_PATH,
        (request, response, parameters) =>
            acceptProposalRoute(request, response, parameters[0]!, articles),
    );
    router.register(
        HTTP_METHOD.POST,
        ARTICLE_PROPOSAL_SUMMARIES_PATH,
        (request, response, parameters) =>
            summarizeProposalRoute(request, response, parameters[0]!, proposalSummaries),
    );
    router.register(
        HTTP_METHOD.POST,
        ARTICLE_RESTORATION_PATH,
        (_request, response, parameters) =>
            restoreRevisionRoute(response, parameters[0]!, parameters[1]!, articles),
    );
}
