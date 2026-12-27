import type { ArticleSummary } from "@skladno/shared";
import { useMemo } from "react";
import { useIntl } from "react-intl";
import { groupArticleChildren } from "../group-article-children.js";


export function useArticleLibraryTree(
    articles: ArticleSummary[],
    selectedArticleId: string | undefined,
    query: string,
) {
    const intl = useIntl();
    const childrenByArticle = useMemo(() => groupArticleChildren(articles), [articles]);
    const normalizedQuery = query.toLowerCase();
    const isArticleMatch = (article: ArticleSummary) =>
        (article.title.trim() || intl.formatMessage({ id: "article.defaultTitle" }))
            .toLowerCase()
            .includes(normalizedQuery);
    const articleIds = new Set(articles.map((article) => article.id));
    const roots = articles.filter((article) => !article.sourceArticleId || !articleIds.has(article.sourceArticleId));
    const getChildArticles = (id: string) => childrenByArticle.get(id) ?? [];
    const selected = articles.find((article) => article.id === selectedArticleId);
    const expandedRootId = selected?.sourceArticleId ?? selected?.id;
    const activeRoots = roots.filter((article) => !article.archived);
    const pinnedRoots = activeRoots
        .filter((article) => article.pinOrder !== undefined)
        .sort((a, b) => a.pinOrder! - b.pinOrder! || a.id.localeCompare(b.id));
    const recentRoots = activeRoots.filter((article) => article.pinOrder === undefined);
    const archivedRoots = roots.filter((article) => article.archived);

    return { roots, getChildArticles, expandedRootId, pinnedRoots, recentRoots, archivedRoots, isArticleMatch };
}


export type ArticleLibraryTree = ReturnType<typeof useArticleLibraryTree>;
