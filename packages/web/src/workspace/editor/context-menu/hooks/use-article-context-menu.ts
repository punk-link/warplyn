
import { useEditorContextMenuFocus } from "./use-editor-context-menu-focus.js";
import { useEditorHistoryAvailability } from "../../toolbar/hooks/use-editor-history-availability.js";
import { useContext, useEffect, useRef, useState, type ContextType } from "react";

import { useIntl } from "react-intl";
import { $getSelection, $setSelection, PASTE_COMMAND, type BaseSelection, type LexicalEditor } from "lexical";
import { EditorSkillContext } from "../../selection/editor-skill-context.js";


import { getDesktopSpellingClient } from "../../../../application/desktop-client.js";
import { useNativeEditorMenu } from "./use-native-editor-menu.js";
import { readEditorClipboard } from "../../clipboard/read-editor-clipboard.js";
import { EditorNotesContext } from "../../notes/editor-notes-context.js";


export function useArticleContextMenu(editor: LexicalEditor) {
    const intl = useIntl();
    const catalog = useContext(EditorSkillContext);
    const notes = useContext(EditorNotesContext);
    const model = useContextMenuState();
    const { state: { position, submenu, canUndo, canRedo, clipboardError },
        update: { setPosition, setSubmenu, setClipboardError },
        refs: { selection, menu, menuGeneration } } = model;

    const hasSelection = selection.current && !selection.current.isCollapsed();
    const restore = () => editor.update(
        () => $setSelection(selection.current?.clone() ?? null),
        {
            discrete: true,
            tag: "assistant-selection-restore",
        }
    );

    const close = (focus = true) => {
        menuGeneration.current += 1;
        setPosition(undefined);
        setSubmenu(undefined);

        if (focus) {
            restore();
            editor.focus();
            window.requestAnimationFrame(() => editor.getRootElement()?.focus());
        }
    };

    useEditorContextMenuBindings(editor, intl, catalog, model, restore);

    useContextMenuDismissal(position, menu, setPosition, setSubmenu);

    useEditorContextMenuFocus(menu, position, submenu);

    const action = (run: () => void) => {
        restore();
        editor.focus();
        run();
        close(false);
    };


    function paste() {
        const generation = menuGeneration.current;
        void readEditorClipboard().then(
            (event) => {
                if (generation === menuGeneration.current)
                    action(() => editor.dispatchCommand(PASTE_COMMAND, event));
            }
        )
            .catch(() => setClipboardError(true));

    }


    return {
        position,
        submenu,
        menu,
        state: { hasSelection, canUndo, canRedo, clipboardError },
        controls: { setSubmenu },
        commands: { action, restore, close, paste },
        catalog,
        notes,
    };
}


function useContextMenuState() {
    const [position, setPosition] = useState<{ top: number; left: number }>();
    const [submenu, setSubmenu] = useState<"skills" | "formatting">();
    const [canUndo, setCanUndo] = useState(false);
    const [canRedo, setCanRedo] = useState(false);
    const [clipboardError, setClipboardError] = useState(false);
    const selection = useRef<BaseSelection | null>(null);
    const menu = useRef<HTMLDivElement>(null);

    const menuGeneration = useRef(0);

    return {
        state: { position, submenu, canUndo, canRedo, clipboardError },
        update: { setPosition, setSubmenu, setCanUndo, setCanRedo, setClipboardError },
        refs: { selection, menu, menuGeneration },
    };
}


function useEditorContextMenuBindings(
    editor: LexicalEditor,
    intl: ReturnType<typeof useIntl>,
    catalog: ContextType<typeof EditorSkillContext>,
    model: ReturnType<typeof useContextMenuState>,
    restore: () => void,
) {
    const refresh = catalog?.refresh;
    const { selection, menuGeneration } = model.refs;
    const { setCanUndo, setCanRedo, setPosition, setSubmenu, setClipboardError } = model.update;
    useNativeEditorMenu(editor, intl, catalog?.skills ?? [], catalog?.prepare, restore);
    useEditorHistoryAvailability(editor, setCanUndo, setCanRedo);

    useEffect(
        () => {
            const open = (event: MouseEvent | KeyboardEvent) => {
                if (event instanceof KeyboardEvent && event.key !== "ContextMenu" && !(event.shiftKey && event.key === "F10"))
                    return;

                editor.read(
                    () => {
                        selection.current = $getSelection()?.clone() ?? null;
                    }
                );

                if (getDesktopSpellingClient()) {
                    void refresh?.();
                    return;
                }

                event.preventDefault();

                menuGeneration.current += 1;
                setClipboardError(false);

                const nativeSelection = window.getSelection();
                const rect = nativeSelection?.rangeCount
                    ? nativeSelection.getRangeAt(0).getBoundingClientRect()
                    : editor.getRootElement()?.getBoundingClientRect();

                setPosition(
                    {
                        left: event instanceof MouseEvent ? event.clientX : rect?.left ?? 0,
                        top: event instanceof MouseEvent ? event.clientY : rect?.bottom ?? 0
                    }
                );
                setSubmenu(undefined);
                void refresh?.();
            };

            const unregister = editor.registerRootListener(
                (root, previous) => {
                    previous?.removeEventListener("contextmenu", open);
                    previous?.removeEventListener("keydown", open);
                    root?.addEventListener("contextmenu", open);
                    root?.addEventListener("keydown", open);
                }
            );

            return () => {
                unregister();
                editor.getRootElement()?.removeEventListener("contextmenu", open);
                editor.getRootElement()?.removeEventListener("keydown", open);
            };
        },
        [editor, refresh, menuGeneration, selection, setClipboardError, setPosition, setSubmenu]
    );


}


function useContextMenuDismissal(
    position: ReturnType<typeof useContextMenuState>["state"]["position"],
    menu: ReturnType<typeof useContextMenuState>["refs"]["menu"],
    setPosition: ReturnType<typeof useContextMenuState>["update"]["setPosition"],
    setSubmenu: ReturnType<typeof useContextMenuState>["update"]["setSubmenu"],
) {
    useEffect(
        () => {
            if (!position)
                return;

            const dismiss = (event: PointerEvent) => {
                if (event.target instanceof Node && !menu.current?.contains(event.target)) {
                    setPosition(undefined);
                    setSubmenu(undefined);
                }
            };

            document.addEventListener("pointerdown", dismiss);

            return () => document.removeEventListener("pointerdown", dismiss);
        },
        [position, menu, setPosition, setSubmenu]
    );


}
