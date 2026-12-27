import { KEY_BINDING_COMMAND } from "@skladno/shared";
import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type RefObject } from "react";

import type { KeyBindingDispatcher } from "../../../../key-bindings/dispatcher.js";


import { enterLibraryResults, moveLibraryFocus } from "../article-library-focus.js";


import type { LibraryView } from "../contracts/library-view.js";


export function useLibraryFrameNavigation(
    collapsed: boolean,
    dispatcher: KeyBindingDispatcher | undefined,
    search: { setQuery: (value: string) => void },
    overlay: { menuRef: RefObject<HTMLDivElement>; modalOpen: boolean; dismissMenu: () => void },
) {
    const { menuRef, modalOpen, dismissMenu } = overlay;
    const [view, setView] = useState<LibraryView>();
    const frameRef = useRef<HTMLElement>(null);
    const drawerRef = useRef<HTMLDivElement>(null);
    const searchRef = useRef<HTMLInputElement>(null);
    const triggerRef = useRef<HTMLButtonElement>();
    const activeView = collapsed ? view : undefined;
    const close = useCallback(
        () => {
            setView(undefined);
            dismissMenu();
            triggerRef.current?.focus();
        },
        [dismissMenu]
    );
    useEffect(
        () => {
            if (!collapsed)
                setView(undefined);
        },
        [collapsed]
    );
    useEffect(
        () => dispatcher?.register(
            KEY_BINDING_COMMAND.SEARCH_ARTICLES,
            () => {
                if (collapsed) {
                    triggerRef.current = frameRef.current?.querySelector<HTMLButtonElement>("[data-library-view=search]") ?? undefined;
                    setView("search");
                }

                searchRef.current?.focus();
            }
        ),
        [collapsed, dispatcher]
    );
    useEffect(
        () => {
            if (!activeView)
                return;

            if (activeView === "search") {
                searchRef.current?.focus();
            } else {
                const selected = drawerRef.current?.querySelector<HTMLButtonElement>("[aria-current=page]");
                const first =
                    drawerRef.current?.querySelector<HTMLButtonElement>("[data-library-article]") ??
                    drawerRef.current?.querySelector<HTMLButtonElement>("header button");
                (selected ?? first)?.focus();
            }
        },
        [activeView]
    );
    useEffect(
        () => {
            if (!activeView || modalOpen)
                return;


            function dismiss(event: PointerEvent) {
                if (!(event.target instanceof Node) || frameRef.current?.contains(event.target) || menuRef.current?.contains(event.target))
                    return;

                close();
            }


            function leave(event: FocusEvent) {
                if (event.target instanceof Element && event.target.closest("dialog[open]"))
                    return;

                if (event.target instanceof Node && !frameRef.current?.contains(event.target) && !menuRef.current?.contains(event.target)) {
                    setView(undefined);
                    dismissMenu();
                }
            }


            document.addEventListener("pointerdown", dismiss);
            document.addEventListener("focusin", leave);

            return () => {
                document.removeEventListener("pointerdown", dismiss);
                document.removeEventListener("focusin", leave);
            };
        },
        [activeView, close, menuRef, modalOpen, dismissMenu]
    );


    function openView(next: LibraryView, trigger: HTMLButtonElement) {
        triggerRef.current = trigger;
        if (view === next) {
            close();
            return;
        }

        search.setQuery("");
        setView(next);
    }


    function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
        if (event.defaultPrevented)
            return;

        if (event.key === "Escape" && activeView && !modalOpen) {
            event.preventDefault();
            close();
            return;
        }

        if (event.key === "Enter" && activeView && event.target instanceof HTMLInputElement) {
            enterLibraryResults(event, drawerRef.current);
            return;
        }

        if (!["ArrowUp", "ArrowDown"].includes(event.key) || event.target instanceof HTMLInputElement)
            return;

        let scope: HTMLElement = event.currentTarget;
        if (drawerRef.current?.contains(document.activeElement))
            scope = drawerRef.current;

        moveLibraryFocus(event, scope);
    }


    return { activeView, frameRef, drawerRef, searchRef, triggerRef, close, openView, handleKeyDown };
}
