import type { Article, ArticleSummary } from "@skladno/shared";
import { useEffect, useRef, useState, type Dispatch, type MutableRefObject, type SetStateAction } from "react";
import type { EditorialWorkspaceClient } from "../../../../../application/client.js";
import type { ArticleWorkspaceFeedback } from "../../contracts/article-workspace-feedback.js";
import { sortArticlesByActivity } from "../article-workspace-articles.js";
import { summarizeArticle } from "@skladno/shared";


export function useArticleCacheSelection(
    client: EditorialWorkspaceClient,
    {
        articlesRef,
        loadArticle,
        setArticles,
    }: {
        articlesRef: MutableRefObject<(Article | ArticleSummary)[]>;
        loadArticle: (articleId: string) => Promise<Article>;
        setArticles: Dispatch<SetStateAction<ArticleSummary[]>>;
    },
    preferences: { preferredId: string | undefined; persist: (articleId: string | undefined) => void },
    { intl, notifyError }: ArticleWorkspaceFeedback,
) {
    const [selectedArticleId, setSelectedArticleId] = useState<string>();
    const [state, setState] = useState<"loading" | "ready" | "error">("loading");
    const [message, setMessage] = useState(() => intl.formatMessage({ id: "workspace.loadingArticles" }));
    const preferredSelectedArticleIdRef = useRef(preferences.preferredId);
    const setPersistedSelectedArticleIdRef = useRef(preferences.persist);
    preferredSelectedArticleIdRef.current = preferences.preferredId;
    setPersistedSelectedArticleIdRef.current = preferences.persist;
    useEffect(
        () => {
            let cancelled = false;
            client
                .listArticleSummaries()
                .then(
                    async (loaded) => {
                        if (cancelled)
                            return;

                        const sorted = sortArticlesByActivity(loaded.map(summarizeArticle));
                        const preferred = preferredSelectedArticleIdRef.current;
                        const selected = sorted.some((article) => article.id === preferred) ? preferred : sorted[0]?.id;
                        articlesRef.current = sorted;
                        setArticles(sorted);
                        if (selected)
                            await loadArticle(selected);

                        const sourceId = sorted.find((article) => article.id === selected)?.sourceArticleId;
                        if (sourceId)
                            await loadArticle(sourceId);

                        if (cancelled)
                            return;

                        setSelectedArticleId(selected);
                        setPersistedSelectedArticleIdRef.current(selected);
                        setState("ready");
                    }
                )
                .catch(
                    () => {
                        if (cancelled)
                            return;

                        setState("error");
                        setMessage(intl.formatMessage({ id: "workspace.serviceUnavailable" }));
                    }
                );
            return () => {
                cancelled = true;
            };
        },
        [client, intl, loadArticle, articlesRef, setArticles]
    );
    useEffect(
        () => {
            if (!selectedArticleId || !articlesRef.current.some((article) => article.id === selectedArticleId))
                return;

            let cancelled = false;
            void loadArticle(selectedArticleId)
                .then(
                    async (article) => {
                        if (article.sourceArticleId)
                            await loadArticle(article.sourceArticleId);
                    }
                )
                .catch(
                    (error) => {
                        if (cancelled)
                            return;

                        setState("error");
                        setMessage(intl.formatMessage({ id: "workspace.serviceUnavailable" }));
                        notifyError(error, { fallbackMessage: intl.formatMessage({ id: "workspace.serviceUnavailable" }) });
                    }
                );

            return () => {
                cancelled = true;
            };
        },
        [selectedArticleId, loadArticle, intl, notifyError, articlesRef]
    );

    return {
        selection: { id: selectedArticleId, setId: setSelectedArticleId, persist: preferences.persist },
        status: { state, setState, message },
    };
}
