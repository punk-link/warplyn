import type { ArticleAttention } from "./contracts/article-attention.js";


export function combineArticleAttention(items: (ArticleAttention | undefined)[]): ArticleAttention {
    return {
        running: items.some((item) => item?.running),
        failed: items.some((item) => item?.failed),
        review: items.some((item) => item?.review),
        translation: items.some((item) => item?.translation),
        findings: items.some((item) => item?.findings),
        unread: items.some((item) => item?.unread),
    };
}


export function hasDismissibleArticleAttention(attention: ArticleAttention | undefined): boolean {
    return Boolean(attention && (attention.failed || attention.review || attention.translation || attention.findings || attention.unread));
}


export type { ArticleAttention } from "./contracts/article-attention.js";
