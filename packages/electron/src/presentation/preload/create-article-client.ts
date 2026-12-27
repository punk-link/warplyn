import { ELECTRON_APPLICATION_METHOD, type EditorialWorkspaceClient } from "@skladno/shared";
import type { ElectronApplicationInvoke } from "./ports/electron-application-invoke.js";


export function createArticleClient(
    invoke: ElectronApplicationInvoke,
): Pick<
    EditorialWorkspaceClient,
    | "listArticles"
    | "listArticleSummaries"
    | "getArticle"
    | "createArticle"
    | "updateArticle"
    | "generateArticleAlternatives"
    | "deleteArticle"
    | "setArticleArchived"
    | "setArticlePinned"
    | "reorderPinnedArticles"
    | "saveArticleDraft"
    | "discardArticleDraft"
    | "saveArticleRevision"
    | "listArticleRevisions"
    | "listArticleRevisionSummaries"
    | "getArticleRevision"
    | "acceptProposal"
    | "summarizeProposal"
    | "restoreRevision"
> {
    return {
        listArticles: () => invoke(ELECTRON_APPLICATION_METHOD.listArticles),
        listArticleSummaries: () => invoke(ELECTRON_APPLICATION_METHOD.listArticleSummaries),
        getArticle: (articleId) => invoke(ELECTRON_APPLICATION_METHOD.getArticle, articleId),
        createArticle: (input) => invoke(ELECTRON_APPLICATION_METHOD.createArticle, input),
        updateArticle: (articleId, input) => invoke(ELECTRON_APPLICATION_METHOD.updateArticle, articleId, input),
        generateArticleAlternatives: (articleId, input) =>
            invoke(ELECTRON_APPLICATION_METHOD.generateArticleAlternatives, articleId, input),
        deleteArticle: (articleId) => invoke(ELECTRON_APPLICATION_METHOD.deleteArticle, articleId),
        setArticleArchived: (articleId, archived) =>
            invoke(ELECTRON_APPLICATION_METHOD.setArticleArchived, articleId, archived),
        setArticlePinned: (articleId, pinned) =>
            invoke(ELECTRON_APPLICATION_METHOD.setArticlePinned, articleId, pinned),
        reorderPinnedArticles: (articleIds) => invoke(ELECTRON_APPLICATION_METHOD.reorderPinnedArticles, articleIds),
        saveArticleDraft: (articleId, input) => invoke(ELECTRON_APPLICATION_METHOD.saveArticleDraft, articleId, input),
        discardArticleDraft: (articleId, expectedDraftVersion) =>
            invoke(ELECTRON_APPLICATION_METHOD.discardArticleDraft, articleId, expectedDraftVersion),
        saveArticleRevision: (articleId, input) =>
            invoke(ELECTRON_APPLICATION_METHOD.saveArticleRevision, articleId, input),
        listArticleRevisions: (articleId) => invoke(ELECTRON_APPLICATION_METHOD.listArticleRevisions, articleId),
        listArticleRevisionSummaries: (articleId) =>
            invoke(ELECTRON_APPLICATION_METHOD.listArticleRevisionSummaries, articleId),
        getArticleRevision: (articleId, revisionId) =>
            invoke(ELECTRON_APPLICATION_METHOD.getArticleRevision, articleId, revisionId),
        acceptProposal: (articleId, input) => invoke(ELECTRON_APPLICATION_METHOD.acceptProposal, articleId, input),
        summarizeProposal: (articleId, input) =>
            invoke(ELECTRON_APPLICATION_METHOD.summarizeProposal, articleId, input),
        restoreRevision: (articleId, revisionId) =>
            invoke(ELECTRON_APPLICATION_METHOD.restoreRevision, articleId, revisionId),
    };
}
