import { $getNearestNodeFromDOMNode, $getNodeByKey, $getRoot, $isTextNode, HISTORIC_TAG, type LexicalEditor } from "lexical";
import type { EditorNote } from "@skladno/shared";
import { getEditorNoteRange } from "./editor-note-range.js";

export const editorNoteSpacingTag = "editor-note-spacing";
const spacingProperty = "--editor-note-gap";


/** Reserve presentation space without adding characters to Article content. */
export function updateEditorNoteSpacing(editor: LexicalEditor, content: string, notes: readonly EditorNote[]) {
    const ends = notes.flatMap(
        (note) => {
            const range = getEditorNoteRange(editor, content, note.anchor);
            if (!range || !(range.endContainer instanceof Text))
                return [];

            return editor.getEditorState().read(
                () => {
                    const node = $getNearestNodeFromDOMNode(range.endContainer);
                    return $isTextNode(node) ? [{ key: node.getKey(), offset: range.endOffset }] : [];
                },
                { editor }
            );
        }
    );
    editor.update(
        () => {
            for (const node of $getRoot().getAllTextNodes()) {
                if (node.getStyle().includes(spacingProperty)) {
                    const style = document.createElement("span").style;
                    style.cssText = node.getStyle();
                    style.removeProperty(spacingProperty);
                    node.setStyle(style.cssText);
                }
            }

            const sorted = ends.sort((a, b) => b.offset - a.offset);
            for (const end of sorted) {
                const node = $getNodeByKey(end.key);
                if (!$isTextNode(node) || end.offset < 1 || end.offset > node.getTextContentSize())
                    continue;

                const prefix = node.splitText(end.offset)[0];
                const style = document.createElement("span").style;
                style.cssText = prefix.getStyle();
                style.setProperty(spacingProperty, "0.35em");
                prefix.setStyle(style.cssText);
            }
        },
        { discrete: true, tag: [editorNoteSpacingTag, HISTORIC_TAG, "skip-dom-selection", "skip-scroll-into-view"] }
    );
}
