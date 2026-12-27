import type { Article, CreateArticleInput, UpdateArticleInput } from "../../article/contracts/article.js";
import type { ArticleSummary } from "../../article/article-summary.js";
import type { ArticleDraft, SaveArticleDraftInput } from "../../draft/contracts/draft.js";
import type { ArticleRevision, SaveArticleRevisionInput } from "../../revision/contracts/revision.js";
import type { RevisionClient } from "../../revision/revisions.js";
import type { AssistantClient, AssistantMessage } from "../../../assistant/assistant.js";

export const articlesPath = "/api/articles";
export const articleSummariesPath = `${articlesPath}/summaries`;
export const createArticlePath = (articleId: string) => `${articlesPath}/${encodeURIComponent(articleId)}`;
export const createArticleArchivePath = (articleId: string) => `${articlesPath}/${encodeURIComponent(articleId)}/archive`;
export const createArticlePinPath = (articleId: string) => `${articlesPath}/${encodeURIComponent(articleId)}/pin`;
export const pinnedArticleOrderPath = `${articlesPath}/pinned-order`;


/** The transport-neutral operations required by the author workspace. */
interface ArticleDraftClient {
    saveArticleDraft(articleId: string, input: SaveArticleDraftInput): Promise<ArticleDraft>;
    discardArticleDraft(articleId: string, expectedDraftVersion: number): Promise<void>;
    saveArticleRevision(articleId: string, input: SaveArticleRevisionInput): Promise<ArticleRevision>;
}


export interface ArticleLibraryClient extends RevisionClient, AssistantClient, ArticleDraftClient {
    generateArticleAlternatives(articleId: string, input: import("../../article/article-alternatives.js").ArticleAlternativesInput): Promise<string[]>;
    listArticles(): Promise<Article[]>;
    listArticleSummaries(): Promise<ArticleSummary[]>;
    getArticle(articleId: string): Promise<Article>;
    createArticle(input: CreateArticleInput): Promise<Article>;
    updateArticle(articleId: string, input: UpdateArticleInput): Promise<Article>;
    deleteArticle(articleId: string): Promise<void>;
    setArticleArchived(articleId: string, archived: boolean): Promise<Article[]>;
    setArticlePinned(articleId: string, pinned: boolean): Promise<Article>;
    reorderPinnedArticles(articleIds: string[]): Promise<Article[]>;
    listAssistantMessageHistory(articleId: string): Promise<import("../../../assistant/history/assistant-message-history.js").AssistantMessageHistory>;
    listAssistantMessages(articleId: string): Promise<AssistantMessage[]>;
}


export { ArticleDraftConflictError } from "../errors/article-draft-conflict-error.js";
export { ArticleRevisionConflictError } from "../errors/article-revision-conflict-error.js";
