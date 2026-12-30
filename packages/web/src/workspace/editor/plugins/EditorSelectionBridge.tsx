import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { useLayoutEffect, useRef } from "react";
import { $getSelection, $isRangeSelection, type LexicalEditor, type RangeSelection, type UpdateListenerPayload } from "lexical";
import type { AssistantSelectionSnapshot } from "../selection/contracts/assistant-selection-snapshot.js";
import { captureAssistantSelection } from "../selection/capture-assistant-selection.js";


type SelectionHandler = (snapshot: AssistantSelectionSnapshot | undefined) => void;


export function EditorSelectionBridge({ onSelectionChange }: { onSelectionChange?: SelectionHandler }) {
    const [editor] = useLexicalComposerContext();
    const previousSelection = useRef<RangeSelection>();

    useLayoutEffect(
        () => {
            const capture = (selection: RangeSelection | undefined) => {
                if (selection)
                    onSelectionChange?.(captureAssistantSelection(editor, selection));
            };

            const unregisterRoot = listenForSelectAll(editor, capture);
            const unregisterUpdate = editor.registerUpdateListener((update) => capture(readChangedSelection(update, previousSelection)));

            return () => {
                unregisterUpdate();
                unregisterRoot();
            };
        },
        [editor, onSelectionChange]
    );

    return null;
}


function readChangedSelection(update: UpdateListenerPayload, previous: { current: RangeSelection | undefined }) {
    const { editorState, dirtyElements, dirtyLeaves, tags } = update;
    if (tags.has("assistant-selection-capture") || tags.has("assistant-selection-restore"))
        return;

    return editorState.read(
        () => {
            const selection = $getSelection();
            if (!$isRangeSelection(selection))
                return;

            const unchanged = previous.current?.is(selection);
            previous.current = selection.clone();
            if (dirtyElements.size || dirtyLeaves.size || unchanged || selection.isCollapsed() || !selection.getTextContent())
                return;

            return selection.clone();
        }
    );
}


function listenForSelectAll(editor: LexicalEditor, capture: (selection: RangeSelection | undefined) => void) {
    const handleKeyUp = (event: KeyboardEvent) => {
        if (event.altKey || event.shiftKey || !(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== "a")
            return;

        capture(editor.getEditorState().read($readSelectedRange));
    };

    return editor.registerRootListener(
        (root) => {
            root?.addEventListener("keyup", handleKeyUp);
            return () => root?.removeEventListener("keyup", handleKeyUp);
        }
    );
}


function $readSelectedRange() {
    const selection = $getSelection();
    return $isRangeSelection(selection) && !selection.isCollapsed() ? selection.clone() : undefined;
}
