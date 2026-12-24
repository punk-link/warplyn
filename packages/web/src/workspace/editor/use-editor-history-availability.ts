import { useEffect } from "react";
import { CAN_UNDO_COMMAND, CAN_REDO_COMMAND, COMMAND_PRIORITY_LOW, type LexicalEditor } from "lexical";


export function useEditorHistoryAvailability(editor: LexicalEditor, setCanUndo: (value: boolean) => void, setCanRedo: (value: boolean) => void) {
    useEffect(
        () => {
            const undo = editor.registerCommand(
                CAN_UNDO_COMMAND,
                (value) => {
                    setCanUndo(value);
                    return false;
                },
                COMMAND_PRIORITY_LOW
            );

            const redo = editor.registerCommand(
                CAN_REDO_COMMAND,
                (value) => {
                    setCanRedo(value);
                    return false;
                },
                COMMAND_PRIORITY_LOW
            );

            return () => {
                undo();
                redo();
            };
        },
        [editor, setCanRedo, setCanUndo]
    );


}
