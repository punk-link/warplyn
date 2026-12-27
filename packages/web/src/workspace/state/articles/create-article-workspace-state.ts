import type { Article, ArticleSummary } from "@skladno/shared";
import type { DraftLifecycleState } from "../../drafts/hooks/useDraftLifecycle.js";
import {
    getDraftPresentationState,
    hasUncommittedDraftChanges,
    type DraftPresentationState,
} from "../../drafts/draft-lifecycle.js";
import type { ArticleWorkspaceCache } from "./cache/hooks/use-article-workspace-cache.js";
import type { ArticleWorkspaceCheckpoint } from "./drafts/hooks/use-article-workspace-checkpoint.js";
import type { ArticleRevisionActions } from "./drafts/create-article-revision-actions.js";
import type { ArticleWorkspaceCommands } from "./create-article-workspace-commands.js";
import type { ArticleComparison } from "./selection/hooks/use-article-comparison.js";
import { getArticleContentForWorkspace } from "./cache/article-workspace-articles.js";


export function createArticleWorkspaceState(
    cache: ArticleWorkspaceCache,
    draftLifecycle: DraftLifecycleState,
    checkpointState: ArticleWorkspaceCheckpoint,
    revisions: ArticleRevisionActions,
    actions: ArticleWorkspaceCommands,
    comparison: ArticleComparison,
) {
    const selected = getSelectedArticleState(cache, draftLifecycle);
    return {
        articles: cache.articles,
        selectedArticle: selected.article,
        selectedArticleId: cache.selection.id,
        sourceArticle: selected.sourceArticle,
        selectArticle: (articleId: string) => {
            if (cache.selection.id && cache.selection.id !== articleId)
                void checkpointState.checkpoint(cache.selection.id).catch(() => undefined);

            cache.status.setState("ready");
            cache.selection.setId(articleId);
            cache.selection.persist(articleId);
        },
        content: selected.draft?.content ?? "",
        getArticleContent: async (article: ArticleSummary) =>
            draftLifecycle.sessionsRef.current[article.id]?.content ??
            getArticleContentForWorkspace(await cache.loadArticle(article.id)),
        setContent: (value: string) => {
            if (!cache.selection.id)
                return;

            draftLifecycle.send({ articleId: cache.selection.id, event: { type: "edit", content: value } });
            checkpointState.scheduleCheckpoint(cache.selection.id, value);
        },
        state:
            cache.status.state === "ready" && cache.selection.id && !selected.article ? "loading" : cache.status.state,
        message: cache.status.message,
        saveState: selected.draft ? getDraftPresentationState(selected.draft) : ("saved" as DraftPresentationState),
        save: revisions.save,
        retry: () => (cache.selection.id ? checkpointState.checkpoint(cache.selection.id) : Promise.resolve()),
        flushSelected: () => (cache.selection.id ? checkpointState.checkpoint(cache.selection.id) : Promise.resolve()),
        discardDraft: revisions.discardDraft,
        hasUncommittedChanges: hasSelectedDraftChanges(selected.article, selected.draft),
        conflict: selected.draft?.conflict,
        comparisonArticleId: comparison.id,
        openComparison: comparison.open,
        closeComparison: comparison.close,
        ...actions,
        updateRevision: revisions.updateRevision,
        applyPersistedArticle: revisions.applyPersistedArticle,
    };
}


function getSelectedArticleState(cache: ArticleWorkspaceCache, draftLifecycle: DraftLifecycleState) {
    const articleId = cache.selection.id;
    const article =
        articleId && cache.articles.some((item) => item.id === articleId)
            ? cache.records.loadedArticles.current.get(articleId)
            : undefined;
    const draft = articleId ? draftLifecycle.sessions[articleId] : undefined;

    return {
        article,
        draft,
        sourceArticle: article?.sourceArticleId
            ? cache.records.loadedArticles.current.get(article.sourceArticleId)
            : undefined,
    };
}


function hasSelectedDraftChanges(
    article: Article | undefined,
    draft: DraftLifecycleState["sessions"][string] | undefined,
): boolean {
    return Boolean(article && draft && hasUncommittedDraftChanges(draft, article.currentRevision.content));
}
