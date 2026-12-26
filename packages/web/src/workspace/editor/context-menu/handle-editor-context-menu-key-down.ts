import type { KeyboardEvent } from "react";


export function handleEditorContextMenuKeyDown(
    event: KeyboardEvent<HTMLDivElement>,
    actions: {
        submenu: "skills" | "formatting" | undefined;
        setSubmenu: (submenu: "skills" | "formatting" | undefined) => void;
        close: (focus?: boolean) => void;
    },
): void {
    if (event.key === "Tab")
        actions.close(false);

    if (event.key === "ArrowRight")
        openActiveSubmenu(event);

    if (event.key === "Escape" || event.key === "ArrowLeft") {
        event.preventDefault();
        if (actions.submenu)
            actions.setSubmenu(undefined);
        else
            actions.close();

        return;
    }

    if (["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key))
        moveEditorMenuFocus(event);
}


function openActiveSubmenu(event: KeyboardEvent<HTMLDivElement>): void {
    if (document.activeElement instanceof HTMLButtonElement && document.activeElement.hasAttribute("aria-haspopup")) {
        event.preventDefault();
        document.activeElement.click();
    }
}


function moveEditorMenuFocus(event: KeyboardEvent<HTMLDivElement>): void {
    const items = [...event.currentTarget.querySelectorAll<HTMLButtonElement>("button:not(:disabled)")];
    const index = items.indexOf(document.activeElement as HTMLButtonElement);
    event.preventDefault();
    let next = index + (event.key === "ArrowDown" ? 1 : -1);
    if (event.key === "Home")
        next = 0;

    if (event.key === "End")
        next = items.length - 1;

    items[(next + items.length) % items.length]?.focus();
}
