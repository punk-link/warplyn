import { useEffect, useRef } from "react";


export function useTypographyRuleFocus(state: string, count: number) {
    const addButton = useRef<HTMLButtonElement>(null);
    const saveButton = useRef<HTMLButtonElement>(null);
    const container = useRef<HTMLElement>(null);
    const focusAdded = useRef(false);
    useEffect(
        () => {
            if (state === "saved" || state === "error")
                saveButton.current?.focus();
        },
        [state]
    );
    useEffect(
        () => {
            if (focusAdded.current) {
                const addedControl = container.current?.querySelectorAll<HTMLSelectElement>("[data-typography-kind]");
                addedControl?.[addedControl.length - 1]?.focus();
                focusAdded.current = false;
            }
        },
        [count]
    );

    return { addButton, saveButton, container, focusAdded };
}
