import type { ArticleDraft, SaveArticleDraftInput } from "@skladno/shared";


export interface ArticleDraftStore {
    saveDraft(articleId: string, input: SaveArticleDraftInput): ArticleDraft;
    discardDraft(articleId: string, expectedDraftVersion: number): void;
}
