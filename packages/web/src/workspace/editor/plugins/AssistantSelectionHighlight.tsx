import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { useEffect } from "react";


const assistantSelectionHighlight = "skladno-assistant-selection";


export function AssistantSelectionHighlight({ active }: { active: boolean }) {
    const [editor] = useLexicalComposerContext();

    useEffect(
        () => {
            const highlights = (
                globalThis.CSS as typeof CSS & {
                    highlights?: { delete(name: string): void; set(name: string, value: unknown): void };
                } | undefined
            )?.highlights;
            const HighlightConstructor = (globalThis as typeof globalThis & { Highlight?: new (range: Range) => unknown }).Highlight;
            if (!highlights || !HighlightConstructor)
                return;

            if (!active) {
                highlights.delete(assistantSelectionHighlight);
                return;
            }

            const captureSelection = () => {
                const selection = window.getSelection();
                const range = selection?.rangeCount ? selection.getRangeAt(0) : undefined;
                const root = editor.getRootElement();
                if (!range || !root?.contains(range.commonAncestorContainer))
                    return;

                highlights.set(assistantSelectionHighlight, new HighlightConstructor(range.cloneRange()));
            };

            captureSelection();

            return editor.registerUpdateListener(captureSelection);
        },
        [active, editor]
    );

    useEffect(
        () => () => {
            (globalThis.CSS as typeof CSS & { highlights?: { delete(name: string): void } } | undefined)?.highlights?.delete(assistantSelectionHighlight);
        },
        []
    );

    return null;
}
