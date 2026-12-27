import { useArticleCacheSelection } from "./use-article-cache-selection.js";
import { summarizeArticle, type Article, type ArticleSummary } from "@skladno/shared";
import { useCallback, useRef, useState } from "react";
import type { EditorialWorkspaceClient } from "../../../../../application/client.js";
import { hydrateDraftLifecycle } from "../../../../drafts/draft-lifecycle.js";
import type { DraftLifecycleState } from "../../../../drafts/hooks/useDraftLifecycle.js";
import { reconcileArticleCache } from "../article-body-cache.js";
import { sortArticlesByActivity } from "../article-workspace-articles.js";
import { usePendingArticleTitles } from "../../attention/hooks/use-pending-article-titles.js";
import type { ArticleWorkspaceFeedback } from "../../contracts/article-workspace-feedback.js";


export function useArticleWorkspaceCache(
    client: EditorialWorkspaceClient,
    draftLifecycle: DraftLifecycleState,
    preferences: { preferredId: string | undefined; persist: (articleId: string | undefined) => void },
    feedback: ArticleWorkspaceFeedback,
) {
    const replaceDraftLifecycle = draftLifecycle.replace;
    const [articles, setArticles] = useState<ArticleSummary[]>([]);

    const articlesRef = useRef<(Article | ArticleSummary)[]>([]);
    const loadedArticles = useRef(new Map<string, Article>());
    const loadingArticles = useRef(new Map<string, Promise<Article>>());


    function replaceArticles(update: (items: (Article | ArticleSummary)[]) => (Article | ArticleSummary)[]) {
        const next = reconcileArticleCache(loadedArticles.current, sortArticlesByActivity(update(articlesRef.current)));
        articlesRef.current = next;
        setArticles(next);
    }


    usePendingArticleTitles(client, articles, loadedArticles, replaceArticles);
    const hydrateArticleDraft = useCallback(
        (article: Article) => {
            if (!draftLifecycle.sessionsRef.current[article.id])
                replaceDraftLifecycle(
                    {
                        ...draftLifecycle.sessionsRef.current,
                        [article.id]: hydrateDraftLifecycle(article),
                    }
                );
        },
        [replaceDraftLifecycle, draftLifecycle.sessionsRef],
    );
    const loadArticle = useCallback(
        async (articleId: string): Promise<Article> => {
            const cached = loadedArticles.current.get(articleId);
            if (cached) {
                hydrateArticleDraft(cached);

                return cached;
            }

            let pending = loadingArticles.current.get(articleId);
            if (!pending) {
                pending = client.getArticle(articleId);
                loadingArticles.current.set(articleId, pending);
            }

            let article: Article;
            try {
                article = await pending;
            } finally {
                loadingArticles.current.delete(articleId);
            }

            loadedArticles.current.set(articleId, article);
            hydrateArticleDraft(article);

            const next = articlesRef.current.map((item) => (item.id === articleId ? summarizeArticle(article) : item));
            articlesRef.current = next;
            setArticles(next);

            return article;
        },
        [client, hydrateArticleDraft],
    );

    const navigation = useArticleCacheSelection(
        client,
        { articlesRef, loadArticle, setArticles },
        preferences,
        feedback,
    );

    return {
        articles,
        selection: navigation.selection,
        status: navigation.status,
        records: { articlesRef, loadedArticles },
        loadArticle,
        replaceArticles,
    };
}


export type ArticleWorkspaceCache = ReturnType<typeof useArticleWorkspaceCache>;
