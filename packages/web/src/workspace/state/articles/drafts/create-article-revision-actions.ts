import type { Article, ArticleRevision } from "@skladno/shared";
import type { EditorialWorkspaceClient } from "../../../../application/client.js";
import { hydrateDraftLifecycle } from "../../../drafts/draft-lifecycle.js";
import type { DraftLifecycleState } from "../../../drafts/hooks/useDraftLifecycle.js";
import type { ArticleWorkspaceCache } from "../cache/hooks/use-article-workspace-cache.js";
import type { ArticleWorkspaceCheckpoint } from "./hooks/use-article-workspace-checkpoint.js";
import type { ArticleWorkspaceFeedback } from "../contracts/article-workspace-feedback.js";
import { notifyTitleGeneration } from "../attention/article-title-notification.js";
import { withPromotedRevision } from "../cache/article-workspace-articles.js";
import { createArticleDraftActions } from "./create-article-draft-actions.js";


export function createArticleRevisionActions(
    client: EditorialWorkspaceClient,
    draftLifecycle: DraftLifecycleState,
    cache: ArticleWorkspaceCache,
    checkpoint: ArticleWorkspaceCheckpoint,
    feedback: ArticleWorkspaceFeedback,
    interfaceLocale: string,
) {
    const {
        records: { loadedArticles },
        replaceArticles,
    } = cache;
    const { intl, notify } = feedback;


    function updateRevision(articleId: string, revision: ArticleRevision) {
        draftLifecycle.send(
            {
                articleId,
                event: { type: "promoted", revisionId: revision.id, content: revision.content },
            }
        );
        replaceArticles(
            (items) =>
                items.map(
                    (article) =>
                        article.id === articleId
                            ? withPromotedRevision(loadedArticles.current.get(articleId) ?? article, revision)
                            : article,
                ),
        );
        notifyTitleGeneration(revision.titleGeneration, intl, notify);
    }


    function applyPersistedArticle(article: Article) {
        draftLifecycle.replace({ ...draftLifecycle.sessionsRef.current, [article.id]: hydrateDraftLifecycle(article) });
        replaceArticles((items) => items.map((item) => (item.id === article.id ? article : item)));
    }


    return {
        ...createArticleDraftActions(
            {
                client,
                draftLifecycle,
                loadedArticles,
                replaceArticles,
                selectedArticleId: cache.selection.id,
                checkpoint: checkpoint.checkpoint,
                updateRevision,
                feedback,
                interfaceLocale,
            }
        ),
        updateRevision,
        applyPersistedArticle,
    };
}


export type ArticleRevisionActions = ReturnType<typeof createArticleRevisionActions>;
