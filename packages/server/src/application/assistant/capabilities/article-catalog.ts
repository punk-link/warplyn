import type { Article, ArticleAlternativesInput, ArticleRevision, UpdateArticleInput } from "@skladno/shared";


export interface ArticleCatalog {
    getArticle(articleId: string): Article | undefined;
    listArticles(): Article[];
    listRevisions(articleId: string): ArticleRevision[];
    updateArticle(articleId: string, input: UpdateArticleInput): Article;
    generateAlternatives(articleId: string, input: ArticleAlternativesInput, signal: AbortSignal, instructions?: string): Promise<string[]>;
}
