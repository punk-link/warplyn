import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { OnChangePlugin } from "@lexical/react/LexicalOnChangePlugin";
import { $getSelection, $isRangeSelection, type RangeSelection } from "lexical";
import type { AssistantSelectionSnapshot } from "../selection/contracts/assistant-selection-snapshot.js";
import { captureAssistantSelection } from "../selection/capture-assistant-selection.js";


export function EditorSelectionBridge({ onSelectionChange }: { onSelectionChange?: (value: AssistantSelectionSnapshot | undefined) => void }) {
    const [editor] = useLexicalComposerContext();
    return <OnChangePlugin ignoreHistoryMergeTagChange ignoreSelectionChange={false} onChange={(state, _editor, tags) => {
        if (tags.has("assistant-selection-capture") || tags.has("assistant-selection-restore"))
            return;

        let selected: RangeSelection | undefined;
        state.read(
            () => {
                const selection = $getSelection();
                if ($isRangeSelection(selection) && !selection.isCollapsed() && selection.getTextContent()) {
                    selected = selection.clone();
                    return;
                }

                if ($isRangeSelection(selection))
                    onSelectionChange?.(undefined);
            }
        );

        if (selected)
            onSelectionChange?.(captureAssistantSelection(editor, selected));
    }} />;
}
