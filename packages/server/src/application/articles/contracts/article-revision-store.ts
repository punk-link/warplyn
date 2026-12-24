import type { AcceptProposalInput, ArticleRevision, ArticleRevisionSummary, SaveArticleRevisionInput } from "@skladno/shared";


export interface ArticleRevisionStore {
    listRevisionSummaries(articleId: string): ArticleRevisionSummary[];
    saveRevision(articleId: string, input: SaveArticleRevisionInput, description?: string): ArticleRevision;
    listRevisions(articleId: string): ArticleRevision[];
    getRevision(articleId: string, revisionId: string): ArticleRevision | undefined;
    acceptProposal(articleId: string, input: AcceptProposalInput, description?: string): ArticleRevision;
    restoreRevision(articleId: string, revisionId: string): ArticleRevision;
    appendArticleRevision(articleId: string, content: string, provenance: Record<string, unknown>, restoredFromRevisionId?: string): ArticleRevision;
}
