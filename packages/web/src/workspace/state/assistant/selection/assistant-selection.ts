import { articleLanguages } from "@skladno/shared";
import { getProviderLanguageName } from "../../editorial/editorial-language.js";
import type { AssistantSelectionScope } from "./contracts/assistant-selection-scope.js";


export function requestedTranslationLanguages(authorMessage: string, languages: readonly string[]): readonly string[] {
    const unique = [...new Set(languages)];
    const requested = articleLanguages
        .filter((language) => authorMessage.toLowerCase().includes(getProviderLanguageName(language).toLowerCase()));

    return requested.length
        ? requested
        : unique;
}


export async function fingerprintArticleContent(content: string): Promise<string> {
    const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(content));
    return [...new Uint8Array(bytes)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}


export async function getAssistantSelectionScope(
    articleId: string,
    snapshot: { markdown: string; preview: string; startOffset: number; endOffset: number },
): Promise<AssistantSelectionScope> {
    return {
        articleId,
        fingerprint: await fingerprintArticleContent(snapshot.markdown),
        preview: snapshot.preview,
        startOffset: snapshot.startOffset,
        endOffset: snapshot.endOffset,
        invalidated: !isUsableSelectionRange(snapshot.markdown, snapshot)
    };
}


export function isUsableSelectionRange(content: string, selection: { startOffset: number; endOffset: number }): boolean {
    const { startOffset, endOffset } = selection;
    return Number.isInteger(startOffset) && Number.isInteger(endOffset) && startOffset >= 0 && endOffset > startOffset &&
        endOffset <= content.length && Boolean(content.slice(startOffset, endOffset).trim()) &&
        !splitsSurrogatePair(content, startOffset) && !splitsSurrogatePair(content, endOffset);
}


function splitsSurrogatePair(content: string, offset: number): boolean {
    const before = content.charCodeAt(offset - 1);
    const after = content.charCodeAt(offset);
    return before >= 0xD800 && before <= 0xDBFF && after >= 0xDC00 && after <= 0xDFFF;
}


export type { AssistantSelectionScope } from "./contracts/assistant-selection-scope.js";
