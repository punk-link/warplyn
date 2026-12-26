import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { CLEAR_HISTORY_COMMAND, HISTORY_MERGE_TAG, type LexicalEditor } from "lexical";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { createArticleMarkdownExporter } from "../markdown/article-markdown-exporter.js";
import { importArticleMarkdown } from "../markdown/markdown.js";


export function EditorBridge(
    { content, onChange, onReady }: { content: string; onChange: (value: string) => void; onReady: (editor: LexicalEditor) => void }
) {
    const [editor] = useLexicalComposerContext();
    const emitted = useRef(content);
    const initialContent = useRef(content);
    const markdownExporter = useMemo(createArticleMarkdownExporter, []);

    useEffect(
        () => {
            onReady(editor);
            editor.update(() => importArticleMarkdown(initialContent.current), { tag: "article-initial" });
        },
        [editor, onReady]
    );

    useEffect(
        () => {
            if (content === emitted.current)
                return;

            emitted.current = content;
            const scroller = editor.getRootElement()?.closest<HTMLElement>("[data-focus-area=article-editor]");
            const scrollTop = scroller?.scrollTop;
            editor.update(
                () => importArticleMarkdown(content),
                {
                    tag: ["article-external", "skip-scroll-into-view", "skip-dom-selection"],
                    onUpdate: () => {
                        if (scroller && scrollTop !== undefined)
                            scroller.scrollTop = scrollTop;
                    },
                }
            );
            editor.dispatchCommand(CLEAR_HISTORY_COMMAND, undefined);
        },
        [content, editor]
    );

    useLayoutEffect(
        () => editor.registerUpdateListener(
            ({ editorState, dirtyElements, dirtyLeaves, prevEditorState, tags }) => {
                markdownExporter.invalidate(dirtyElements);
                if (
                    tags.has(HISTORY_MERGE_TAG) || tags.has("article-initial") || tags.has("article-external") ||
                    tags.has("assistant-selection-capture") || tags.has("assistant-selection-restore") ||
                    prevEditorState.isEmpty() || (dirtyElements.size === 0 && dirtyLeaves.size === 0)
                )
                    return;

                editorState.read(
                    () => {
                        const markdown = markdownExporter.export();
                        if (markdown !== emitted.current) {
                            emitted.current = markdown;
                            onChange(markdown);
                        }
                    }
                );
            }
        ),
        [editor, markdownExporter, onChange]
    );

    return null;
}
