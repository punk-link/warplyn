import { useLayoutEffect, useRef, type RefObject } from "react";


export function useEditorContextMenuFocus(
    menu: RefObject<HTMLDivElement>,
    position: { top: number; left: number } | undefined,
    submenu: "skills" | "formatting" | undefined,
): void {
    const previousSubmenu = useRef<typeof submenu>();
    useLayoutEffect(
        () => {
            if (!position || !menu.current)
                return;

            const element = menu.current;
            element.style.left = `${Math.max(0, Math.min(position.left, window.innerWidth - element.offsetWidth))}px`;
            element.style.top = `${Math.max(0, Math.min(position.top, window.innerHeight - element.offsetHeight))}px`;
            const trigger = previousSubmenu.current;
            const target =
                !submenu && trigger ? element.querySelector<HTMLElement>(`[data-editor-submenu="${trigger}"]`) : undefined;
            (target ?? element.querySelector<HTMLElement>("button:not(:disabled)"))?.focus();
            previousSubmenu.current = submenu;
        },
        [menu, position, submenu]
    );
}
