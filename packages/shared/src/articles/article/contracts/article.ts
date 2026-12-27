import type { EditorNoteChange } from "../../notes/editor-notes.js";


export interface CreateArticleInput {
    id?: string;
    title: string;
    content: string;
    provenance?: Record<string, unknown>;
    language?: string;
    audience?: string;
    publishingProfileId?: string;
    sourceArticleId?: string;
    sourceRevisionId?: string;
}


/** An Article-level change that never affects its immutable Revision history. */
export interface UpdateArticleInput {
    regenerateTitle?: boolean;
    title?: string;
    language?: string;
    publishingProfileId?: string;
    editorNoteChange?: EditorNoteChange;
}


export type { Article } from "../entities/article.js";
