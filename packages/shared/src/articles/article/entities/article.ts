import type { ArticleDraft } from "../../draft/contracts/draft.js";
import type { ArticleRevision } from "../../revision/contracts/revision.js";
import type { EditorNote } from "../../notes/editor-notes.js";


export interface Article {
    id: string;
    title: string;
    createdAt: string;
    updatedAt: string;
    currentRevisionId: string;
    currentRevision: ArticleRevision;
    draft?: ArticleDraft;
    language?: string;
    audience?: string;
    publishingProfileId?: string;
    sourceArticleId?: string;
    sourceRevisionId?: string;
    sourceRevisionNumber?: number;
    archived?: boolean;
    /** Only original Articles have a group pin position. */
    pinOrder?: number;
    editorNotes?: EditorNote[];
}
