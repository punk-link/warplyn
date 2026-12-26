import { $generateNodesFromDOM } from "@lexical/html";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { $getSelection, $isRangeSelection, COMMAND_PRIORITY_CRITICAL, PASTE_COMMAND } from "lexical";
import { useEffect } from "react";
import { sanitizeRichPasteDocument } from "../clipboard/paste.js";


export function SupportedPastePlugin() {
    const [editor] = useLexicalComposerContext();

    useEffect(
        () => editor.registerCommand(
            PASTE_COMMAND,
            (event) => {
                const clipboard = event instanceof ClipboardEvent
                    ? event.clipboardData
                    : null;
                const html = clipboard?.getData("text/html") ?? "";
                if (!clipboard || !html)
                    return false;

                event.preventDefault();
                const plainText = clipboard.getData("text/plain");
                const usePlainText = html.length > 250_000;

                editor.update(
                    () => {
                        const selection = $getSelection();
                        if (!$isRangeSelection(selection))
                            return;

                        if (usePlainText) {
                            selection.insertText(plainText);
                            return;
                        }

                        const document = sanitizeRichPasteDocument(html);
                        selection.insertNodes($generateNodesFromDOM(editor, document));
                    }
                );

                return true;
            },
            COMMAND_PRIORITY_CRITICAL
        ),
        [editor]
    );

    return null;
}
