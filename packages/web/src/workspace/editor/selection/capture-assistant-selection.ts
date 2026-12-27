import { $createRangeSelection, $setSelection, createEditor, type LexicalEditor, type RangeSelection } from "lexical";
import { articleEditorNodes } from "../article-editor-config.js";
import type { AssistantSelectionSnapshot } from "./contracts/assistant-selection-snapshot.js";
import { exportArticleMarkdown } from "../markdown/markdown.js";


export function captureAssistantSelection(editor: LexicalEditor, selection: RangeSelection): AssistantSelectionSnapshot | undefined {
    const originalState = editor.getEditorState();
    const boundaries = originalState.read(
        () => {
            const points = selection.getStartEndPoints();
            return selection.isBackward() ? [points[1], points[0]] : points;
        }
    );

    const nonce = crypto.randomUUID().replaceAll("-", "");
    const startMarker = `skladnoselectionstart${nonce}`;
    const endMarker = `skladnoselectionend${nonce}`;
    const preview = originalState.read(() => selection.getTextContent());
    const snapshotEditor = createEditor(
        {
            namespace: `assistant-selection-${nonce}`,
            nodes: articleEditorNodes,
            onError: (error) => {
                throw error;
            },
        }
    );
    snapshotEditor.setEditorState(originalState.clone(null));
    let snapshot: AssistantSelectionSnapshot | undefined;

    snapshotEditor.update(
        () => {
            const insertAt = (boundary: typeof boundaries[number], text: string) => {
                const cursor = $createRangeSelection();
                cursor.anchor.set(boundary.key, boundary.offset, boundary.type);
                cursor.focus.set(boundary.key, boundary.offset, boundary.type);
                $setSelection(cursor);
                cursor.insertText(text);
            };

            const [startBoundary, endBoundary] = boundaries;
            insertAt(endBoundary, endMarker);
            insertAt(startBoundary, startMarker);
            const markdown = exportArticleMarkdown();
            const start = markdown.indexOf(startMarker);
            const end = markdown.indexOf(endMarker);
            if (start >= 0 && end > start)
                snapshot = {
                    markdown: `${markdown.slice(0, start)}${markdown.slice(start + startMarker.length, end)}${markdown.slice(end + endMarker.length)}`,
                    preview,
                    startOffset: start,
                    endOffset: end - startMarker.length,
                };
        },
        { discrete: true, tag: "assistant-selection-capture" }
    );

    return snapshot;
}
