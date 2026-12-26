import {
    APPLICATION_ERROR,
    ELECTRON_APPLICATION_METHOD,
    HTTP_STATUS,
    type ElectronApplicationMethod,
} from "@skladno/shared";
import { type ApplicationServices } from "../../application/application-services.js";
import { ApplicationServiceError } from "../../application/errors/application-service-error.js";
import { readIdentifier } from "./electron-read-identifier.js";
import { type ElectronApplicationInvocation } from "./electron-application-invocation.js";


function getArticleOrThrow(services: ApplicationServices, articleId: string) {
    const article = services.articles.getArticle(articleId);
    if (!article)
        throw new ApplicationServiceError(APPLICATION_ERROR.ARTICLE_NOT_FOUND, HTTP_STATUS.NOT_FOUND);

    return article;
}


function getRevisionOrThrow(services: ApplicationServices, articleId: string, revisionId: string) {
    const revision = services.articles.getRevision(articleId, revisionId);
    if (!revision)
        throw new ApplicationServiceError(APPLICATION_ERROR.REVISION_NOT_FOUND, HTTP_STATUS.NOT_FOUND);

    return revision;
}


function reorderPinnedArticles(value: unknown, services: ApplicationServices) {
    if (!Array.isArray(value) || value.some((id) => typeof id !== "string"))
        throw new ApplicationServiceError(APPLICATION_ERROR.INVALID_REQUEST, HTTP_STATUS.BAD_REQUEST);

    return services.articles.reorderPinnedArticles(value);
}


export const articleInvocations = {
    [ELECTRON_APPLICATION_METHOD.listArticleSummaries]: (_args, services) => services.articles.listArticleSummaries(),
    [ELECTRON_APPLICATION_METHOD.getArticle]: (args, services) => getArticleOrThrow(services, readIdentifier(args[0])),
    [ELECTRON_APPLICATION_METHOD.listArticleRevisionSummaries]: (args, services) =>
        services.articles.listRevisionSummaries(readIdentifier(args[0])),
    [ELECTRON_APPLICATION_METHOD.getArticleRevision]: (args, services) =>
        getRevisionOrThrow(services, readIdentifier(args[0]), readIdentifier(args[1])),
    [ELECTRON_APPLICATION_METHOD.listArticles]: (_args, services) => services.articles.listArticles(),
    [ELECTRON_APPLICATION_METHOD.createArticle]: (args, services) =>
        services.articles.createArticle(args[0] as import("@skladno/shared").CreateArticleInput),
    [ELECTRON_APPLICATION_METHOD.updateArticle]: (args, services) =>
        services.articles.updateArticle(String(args[0]), args[1] as import("@skladno/shared").UpdateArticleInput),
    [ELECTRON_APPLICATION_METHOD.generateArticleAlternatives]: (args, services) =>
        services.articles.generateAlternatives(readIdentifier(args[0]), args[1]),
    [ELECTRON_APPLICATION_METHOD.deleteArticle]: (args, services) => services.articles.deleteArticle(String(args[0])),
    [ELECTRON_APPLICATION_METHOD.setArticleArchived]: (args, services) =>
        services.articles.setArticleArchived(String(args[0]), args[1] === true),
    [ELECTRON_APPLICATION_METHOD.setArticlePinned]: (args, services) =>
        services.articles.setArticlePinned(String(args[0]), args[1] === true),
    [ELECTRON_APPLICATION_METHOD.reorderPinnedArticles]: (args, services) => reorderPinnedArticles(args[0], services),
    [ELECTRON_APPLICATION_METHOD.saveArticleDraft]: (args, services) =>
        services.articles.saveDraft(String(args[0]), args[1] as import("@skladno/shared").SaveArticleDraftInput),
    [ELECTRON_APPLICATION_METHOD.discardArticleDraft]: (args, services) =>
        services.articles.discardDraft(String(args[0]), Number(args[1])),
    [ELECTRON_APPLICATION_METHOD.saveArticleRevision]: (args, services) =>
        services.articles.saveRevisionWithDescription(
            String(args[0]),
            args[1] as import("@skladno/shared").SaveArticleRevisionInput,
            new AbortController().signal,
        ),
    [ELECTRON_APPLICATION_METHOD.listArticleRevisions]: (args, services) =>
        services.articles.listRevisions(String(args[0])),
    [ELECTRON_APPLICATION_METHOD.acceptProposal]: (args, services) =>
        services.articles.acceptProposalWithDescription(
            String(args[0]),
            args[1] as import("@skladno/shared").AcceptProposalInput,
            new AbortController().signal,
        ),
    [ELECTRON_APPLICATION_METHOD.summarizeProposal]: (args, services) =>
        services.proposalSummaries.summarize(String(args[0]), args[1], new AbortController().signal),
    [ELECTRON_APPLICATION_METHOD.restoreRevision]: (args, services) =>
        services.articles.restoreRevisionWithTitle(String(args[0]), String(args[1])),
} satisfies Partial<Record<ElectronApplicationMethod, ElectronApplicationInvocation>>;
