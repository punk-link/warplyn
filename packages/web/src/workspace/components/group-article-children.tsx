import { type ArticleSummary } from "@skladno/shared";


export function groupArticleChildren(articles: readonly ArticleSummary[]): Map<string, ArticleSummary[]> {
    const children = new Map<string, ArticleSummary[]>();
    for (const article of articles) {
        if (!article.sourceArticleId)
            continue;

        const siblings = children.get(article.sourceArticleId) ?? [];
        siblings.push(article);
        children.set(article.sourceArticleId, siblings);
    }

    return children;
}
