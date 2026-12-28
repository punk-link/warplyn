import { createEditorNoteAnchor } from "@skladno/shared";
import { $getRoot, createEditor } from "lexical";
import { expect, it } from "vitest";
import { articleEditorNodes } from "../../../../src/workspace/editor/article-editor-config.js";
import { updateEditorNoteSpacing } from "../../../../src/workspace/editor/notes/editor-note-spacing.js";
import { getEditorNoteRange } from "../../../../src/workspace/editor/notes/editor-note-range.js";
import { exportArticleMarkdown, importArticleMarkdown } from "../../../../src/workspace/editor/markdown/markdown.js";


it.each(["before selected after", "before **selected** after"])(
    "reserves and removes note space without changing prose or Markdown: %s",
    (content) => {
        const editor = createEditor(
            {
                namespace: "note-spacing",
                nodes: articleEditorNodes,
                onError: (error) => {
                    throw error;
                }
            }
        );
        const root = document.createElement("div");
        document.body.append(root);
        editor.setRootElement(root);
        try {
            editor.update(() => importArticleMarkdown(content), { discrete: true });
            const start = content.indexOf("selected");
            const anchor = createEditorNoteAnchor(content, start, start + 8, "selected");
            const notes = [{ id: "note", text: "Guidance", version: 1, anchor }];
            for (let iteration = 0; iteration < 2; iteration++) {
                updateEditorNoteSpacing(editor, content, notes);
                expect(root.querySelector('[style*="--editor-note-gap"]')?.textContent).toContain("selected");
                expect(editor.getEditorState().read(exportArticleMarkdown)).toBe(content);
                expect(editor.getEditorState().read(() => $getRoot().getTextContent())).toBe("before selected after");
                expect(getEditorNoteRange(editor, content, anchor)?.toString()).toBe("selected");
            }

            updateEditorNoteSpacing(editor, content, []);
            expect(root.querySelector('[style*="--editor-note-gap"]')).toBeNull();
            expect(editor.getEditorState().read(exportArticleMarkdown)).toBe(content);
        } finally {
            editor.setRootElement(null);
            root.remove();
        }
    }
);
