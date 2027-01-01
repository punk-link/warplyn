import { getRelevantEditorNotes, resolveEditorNoteAnchor, type EditorNote, type EditorNoteScope } from "@skladno/shared";


export function getEditorNoteGuidance(
    notes: readonly EditorNote[],
    content: string,
    scope: EditorNoteScope
): string {
    const relevant = getRelevantEditorNotes(notes, content, scope);
    if (!relevant.length)
        return "";

    const guidance = relevant.map(
        (note) => {
            const anchor = resolveEditorNoteAnchor(content, note.anchor)!;
            const start = Math.max(anchor.startOffset, scope.kind === "selection" ? scope.startOffset : 0);
            const end = Math.min(anchor.endOffset, scope.kind === "selection" ? scope.endOffset : content.length);

            return { passage: content.slice(start, end), guidance: note.text };
        }
    );

    return `\n\n${JSON.stringify({ authorEditorNotes: guidance })}`;
}
