import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { $getSelection, $isRangeSelection, COMMAND_PRIORITY_HIGH, PASTE_COMMAND } from "lexical";
import { useEffect } from "react";


export function PlainTextPaste() {
    const [editor] = useLexicalComposerContext();
    useEffect(
        () => editor.registerCommand(
            PASTE_COMMAND,
            (event: ClipboardEvent) => {
                const text = event.clipboardData?.getData("text/plain");
                const selection = $getSelection();
                if (text === undefined || !$isRangeSelection(selection))
                    return false;

                event.preventDefault();
                selection.insertText(text);

                return true;
            },
            COMMAND_PRIORITY_HIGH
        ),
        [editor]
    );

    return null;
}
