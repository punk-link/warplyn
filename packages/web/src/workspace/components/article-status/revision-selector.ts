import type { ArticleRevision, ArticleRevisionSummary } from "@skladno/shared";


export interface RevisionSelector {
    revisions: readonly (ArticleRevisionSummary | ArticleRevision)[];
    currentRevisionId: string;
    selectForRestore: (revision: ArticleRevision | ArticleRevisionSummary) => void;
}
