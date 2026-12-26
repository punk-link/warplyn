import type { Article, ArticleSummary, CreateArticleInput, UpdateArticleInput } from "@skladno/shared";


export interface ArticleStore {
    listArticleSummaries(): ArticleSummary[];
    listArticles(): Article[];
    createArticle(input: CreateArticleInput): Article;
    getArticle(articleId: string): Article | undefined;
    updateArticle(articleId: string, input: UpdateArticleInput): Article;
    deleteArticle(articleId: string): void;
    setArticleArchived(articleId: string, archived: boolean): Article[];
    setArticlePinned(articleId: string, pinned: boolean): Article;
    reorderPinnedArticles(articleIds: string[]): Article[];
}
