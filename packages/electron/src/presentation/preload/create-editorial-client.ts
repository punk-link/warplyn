import { ELECTRON_APPLICATION_METHOD, type EditorialWorkspaceClient } from "@skladno/shared";
import type { ElectronApplicationInvoke } from "./ports/electron-application-invoke.js";
import type { ElectronApplicationStream } from "./ports/electron-application-stream.js";


export function createEditorialClient(
    invoke: ElectronApplicationInvoke,
    stream: ElectronApplicationStream,
    createStreamId: () => string,
): Pick<
    EditorialWorkspaceClient,
    | "listFactChecks"
    | "resolveFactCheckFinding"
    | "getStyleCorpus"
    | "addStyleCorpusItem"
    | "setStyleCorpusItemIncluded"
    | "setStyleCorpusRules"
    | "setTypographyRules"
    | "setTypographyConfiguration"
    | "getArticleTypography"
    | "getTypographyReview"
    | "rebuildStyleCorpus"
    | "getArticleStyleRules"
    | "setArticleStyleRules"
    | "addArticleRevisionStyleCorpusItem"
    | "removeStyleCorpusItem"
    | "streamEditorial"
> {
    return {
        listFactChecks: (articleId) => invoke(ELECTRON_APPLICATION_METHOD.listFactChecks, articleId),
        resolveFactCheckFinding: (articleId, occurrenceId, resolution) =>
            invoke(ELECTRON_APPLICATION_METHOD.resolveFactCheckFinding, articleId, occurrenceId, resolution),
        getStyleCorpus: () => invoke(ELECTRON_APPLICATION_METHOD.getStyleCorpus),
        addStyleCorpusItem: (input) => invoke(ELECTRON_APPLICATION_METHOD.addStyleCorpusItem, input),
        setStyleCorpusItemIncluded: (id, included) =>
            invoke(ELECTRON_APPLICATION_METHOD.setStyleCorpusItemIncluded, id, included),
        setStyleCorpusRules: (rules) => invoke(ELECTRON_APPLICATION_METHOD.setStyleCorpusRules, rules),
        setTypographyRules: (rules) => invoke(ELECTRON_APPLICATION_METHOD.setTypographyRules, rules),
        setTypographyConfiguration: (input) => invoke(ELECTRON_APPLICATION_METHOD.setTypographyConfiguration, input),
        getArticleTypography: (articleId) => invoke(ELECTRON_APPLICATION_METHOD.getArticleTypography, articleId),
        getTypographyReview: (articleId) => invoke(ELECTRON_APPLICATION_METHOD.getTypographyReview, articleId),
        rebuildStyleCorpus: () => invoke(ELECTRON_APPLICATION_METHOD.rebuildStyleCorpus),
        getArticleStyleRules: (articleId) => invoke(ELECTRON_APPLICATION_METHOD.getArticleStyleRules, articleId),
        setArticleStyleRules: (articleId, rules) =>
            invoke(ELECTRON_APPLICATION_METHOD.setArticleStyleRules, articleId, rules),
        addArticleRevisionStyleCorpusItem: (articleId, revisionId) =>
            invoke(ELECTRON_APPLICATION_METHOD.addArticleRevisionStyleCorpusItem, articleId, revisionId),
        removeStyleCorpusItem: (materialId) => invoke(ELECTRON_APPLICATION_METHOD.removeStyleCorpusItem, materialId),
        streamEditorial: (articleId, input, onEvent, signal) => {
            const streamId = createStreamId();

            return stream(
                { kind: "editorial", request: { streamId, kind: "editorial", articleId, input }, onEvent },
                signal,
            );
        },
    };
}
