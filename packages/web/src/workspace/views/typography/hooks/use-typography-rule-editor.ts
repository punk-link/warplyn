import { typographyIssues, type TypographyDefinition, type TypographyRule } from "@skladno/shared";
import { useEffect, useRef, useState } from "react";
import { defaultTypographyDefinition } from "../typography-presentation.js";


export function useTypographyRuleEditor(rules: TypographyRule[], save: (rules: TypographyRule[]) => Promise<void>) {
    const [draft, setDraft] = useState(rules);
    const [editingId, setEditingId] = useState<string>();
    const [state, setState] = useState<"idle" | "saving" | "saved" | "error">("idle");
    const savedRules = useRef(JSON.stringify(rules));
    useEffect(
        () => {
            const previous = savedRules.current;
            setDraft((current) => JSON.stringify(current) === previous ? rules : current);
            savedRules.current = JSON.stringify(rules);
        },
        [rules]
    );
    const change = (id: string, definition: TypographyDefinition) => {
        setDraft((items) => items.map((item) => item.id === id ? { ...item, definition } : item));
        setState("idle");
    };
    const submit = async () => {
        setState("saving");
        try {
            await save(draft);
            setEditingId(undefined);
            setState("saved");
        } catch {
            setState("error");
        }
    };
    const add = () => {
        const id = crypto.randomUUID();
        setEditingId(id);
        setDraft((items) => [...items, { id, definition: defaultTypographyDefinition("ellipsis") }]);
        setState("idle");
    };
    const remove = (id: string) => {
        setDraft((items) => items.filter((item) => item.id !== id));
        if (editingId === id)
            setEditingId(undefined);

        setState("idle");
    };

    return {
        draft,
        editingId,
        state,
        validation: { issues: typographyIssues(draft), dirty: JSON.stringify(draft) !== JSON.stringify(rules) },
        change,
        submit,
        add,
        remove,
        toggle: (id: string) => setEditingId((current) => current === id ? undefined : id),
    };
}
