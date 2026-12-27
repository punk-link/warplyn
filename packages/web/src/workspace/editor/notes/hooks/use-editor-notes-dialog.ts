import { useLayoutEffect, useRef, useState } from "react";

import { type EditorNote, type EditorNoteAnchor, type EditorNoteChange } from "@skladno/shared";

import type { EditorNotesBinding } from "../contracts/editor-notes-binding.js";


export function useEditorNotesDialog(binding: EditorNotesBinding, initialNote: EditorNote | undefined, capture: () => EditorNoteAnchor | undefined) {
    const [reattachment] = useState(capture);
    const [selected, setSelected] = useState(
        () => {
            if (initialNote || !reattachment)
                return initialNote;

            return { id: crypto.randomUUID(), version: 0, text: "", anchor: reattachment };
        }
    );
    const [text, setText] = useState(initialNote?.text ?? "");
    const [pending, setPending] = useState(false);
    const [failed, setFailed] = useState(false);
    const [anchor, setAnchor] = useState(selected?.anchor);
    const dialog = useRef<HTMLDialogElement>(null);
    const [discardAction, setDiscardAction] = useState<(() => void)>();
    const dirty = Boolean(selected && (text !== selected.text || anchor !== selected.anchor));


    function navigate(action: () => void) {
        if (dirty)
            setDiscardAction(() => action);
        else
            action();
    }


    function keepEditing() {
        setDiscardAction(undefined);
        dialog.current?.querySelector("textarea")?.focus();
    }


    useLayoutEffect(
        () => {
            const element = dialog.current;
            if (element && typeof element.showModal === "function")
                element.showModal();
            else
                element?.setAttribute("open", "");

            const guidance = element?.querySelector("textarea");
            guidance?.focus();
            guidance?.select();

            return () => element?.close?.();
        },
        []
    );


    async function change(input: EditorNoteChange) {
        setDiscardAction(undefined);
        setPending(true);
        setFailed(false);

        try {
            await binding.change(input);
            if (input.kind === "save" || selected?.id === input.id) {
                setSelected(undefined);
                setText("");
                setAnchor(undefined);
            }
        } catch {
            setFailed(true);
        } finally {
            setPending(false);
        }
    }


    function edit(note: EditorNote) {
        setSelected(note);
        setText(note.text);
        setAnchor(note.anchor);
        dialog.current?.querySelector("textarea")?.focus();
    }


    const selectedIndex = binding.items.findIndex((note) => note.id === selected?.id);

    return {
        dialog,
        state: { reattachment, selected, text, pending, failed, anchor, discardAction, selectedIndex },
        actions: { navigate, keepEditing, change, edit, setAnchor, setText, setDiscardAction },
    };
}
