


/** A compare-and-swap mutable checkpoint. Omit expectedDraftVersion to create the first checkpoint. */
export interface SaveArticleDraftInput {
    content: string;
    baseRevisionId: string;
    expectedDraftVersion?: number;
}


export type { ArticleDraft } from "../entities/article-draft.js";
