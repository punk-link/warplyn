import type { Article, CreateEditorialArtifactInput, EditorialArtifact, FactCheck, StyleProfile } from "@skladno/shared";
import type { FactCheckArtifactStore } from "../fact-checking/ports/fact-check-artifact-store.js";
import type { FactCheckRunStore } from "../fact-checking/ports/fact-check-run-store.js";


interface EditorialArticleStore {
    getArticle(articleId: string): Article | undefined;
}


interface EditorialSessionStore {
    getEditorialSession(articleId: string): import("@skladno/shared").EditorialSession | undefined;
    saveEditorialSession(
        articleId: string,
        session: Pick<import("@skladno/shared").EditorialSession,
         "continuationToken" | "connectionId" | "provider" | "model">
    ): void;

    removeEditorialSession(articleId: string): void;
}


interface EditorialStyleCorpusStore {
    getArticleTypography?(articleId: string): import("@skladno/shared").ArticleTypography | undefined;
    getStyleCorpus(): { profile?: StyleProfile; status: "empty" | "outdated" | "ready" };
    getArticleStyleRules(articleId: string): string;
}


interface EditorialArtifactsStore extends FactCheckArtifactStore {
    createEditorialArtifact(input: CreateEditorialArtifactInput): EditorialArtifact;
}


interface FactChecksStore extends FactCheckRunStore { listFactChecks(articleId: string): FactCheck[]; }


export interface EditorialServiceStores {
    articles: EditorialArticleStore;
    sessions: EditorialSessionStore;
    styleCorpus: EditorialStyleCorpusStore;
    artifacts: EditorialArtifactsStore;
    factChecks: FactChecksStore;
}
