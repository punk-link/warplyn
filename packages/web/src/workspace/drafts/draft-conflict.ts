import type { Article, ArticleDraft } from "@skladno/shared";


export interface DraftConflict {
    article: Article;
    draft?: ArticleDraft;
    localContent: string;
}
