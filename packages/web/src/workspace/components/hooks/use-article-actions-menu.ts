import { useEffect, useLayoutEffect, useRef, useState } from "react";


export function useArticleActionsMenu() {
    const moreActions = useRef<HTMLButtonElement>(null);
    const moreActionsMenu = useRef<HTMLDivElement>(null);
    const [moreActionsOpen, setMoreActionsOpen] = useState(false);
    const [moreActionsPosition, setMoreActionsPosition] = useState<{ top: number; left: number }>();

    useLayoutEffect(
        () => {
            if (!moreActionsOpen || !moreActions.current || !moreActionsMenu.current)
                return;

            const updatePosition = () => {
                const anchor = moreActions.current;
                const menu = moreActionsMenu.current;
                if (!anchor || !menu)
                    return;

                const rect = anchor.getBoundingClientRect();
                setMoreActionsPosition(
                    {
                        top: Math.max(0, Math.min(rect.bottom + 4, window.innerHeight - menu.offsetHeight)),
                        left: Math.max(0, Math.min(rect.right - menu.offsetWidth, window.innerWidth - menu.offsetWidth)),
                    }
                );
            };

            updatePosition();
            moreActionsMenu.current.querySelector<HTMLButtonElement>("[role=menuitem]:not(:disabled)")?.focus();
            window.addEventListener("resize", updatePosition);
            window.addEventListener("scroll", updatePosition, true);

            return () => {
                window.removeEventListener("resize", updatePosition);
                window.removeEventListener("scroll", updatePosition, true);
            };
        },
        [moreActionsOpen]
    );

    useEffect(
        () => {
            if (!moreActionsOpen)
                return;

            const dismiss = (event: PointerEvent) => {
                if (event.target instanceof Node && !moreActions.current?.contains(event.target) && !moreActionsMenu.current?.contains(event.target))
                    setMoreActionsOpen(false);
            };
            const escape = (event: globalThis.KeyboardEvent) => {
                if (event.key !== "Escape")
                    return;

                event.preventDefault();
                setMoreActionsOpen(false);
                moreActions.current?.focus();
            };

            document.addEventListener("pointerdown", dismiss);
            document.addEventListener("keydown", escape);

            return () => {
                document.removeEventListener("pointerdown", dismiss);
                document.removeEventListener("keydown", escape);
            };
        },
        [moreActionsOpen]
    );


    function closeMoreActions(restoreFocus = true) {
        setMoreActionsOpen(false);
        if (restoreFocus)
            requestAnimationFrame(() => moreActions.current?.focus());
    }


    return { moreActions, moreActionsMenu, moreActionsOpen, moreActionsPosition, setMoreActionsOpen, closeMoreActions };
}
