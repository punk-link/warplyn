import type { ArticleSummary } from "@skladno/shared";
import { useEffect, useRef, useState } from "react";
import { useIntl } from "react-intl";
import type { Notifications } from "../../../../notifications/contracts/notifications.js";


export function useArticleLibraryMenu(notifyError: Notifications["notifyError"] | undefined) {
    const intl = useIntl();
    const reportError = notifyError ?? (() => undefined);
    const [menuArticleId, setMenuArticleId] = useState<string>();
    const [menuPosition, setMenuPosition] = useState<{ x: number; y: number }>();
    const [deleteTarget, setDeleteTarget] = useState<ArticleSummary>();
    const menuRef = useRef<HTMLDivElement>(null);
    const triggerRefs = useRef(new Map<string, HTMLButtonElement>());
    useEffect(
        () => {
            if (!menuArticleId)
                return;

            menuRef.current?.querySelector<HTMLButtonElement>("[role=menuitem]:not(:disabled)")?.focus();
            const dismiss = (event: MouseEvent) => {
                if (!menuRef.current?.contains(event.target as Node)) {
                    setMenuArticleId(undefined);
                    requestAnimationFrame(() => triggerRefs.current.get(menuArticleId)?.focus());
                }
            };

            window.addEventListener("mousedown", dismiss);

            return () => window.removeEventListener("mousedown", dismiss);
        },
        [menuArticleId]
    );


    function closeMenu() {
        const id = menuArticleId;
        setMenuArticleId(undefined);
        if (id)
            requestAnimationFrame(() => triggerRefs.current.get(id)?.focus());
    }


    function run(action: () => Promise<void>) {
        void action().catch((error) => reportError(error, { fallbackMessage: intl.formatMessage({ id: "workspace.updateArticleFailed" }) }));
        closeMenu();
    }


    function runFile(action: () => Promise<unknown>, importing = false) {
        const id = menuArticleId;
        setMenuArticleId(undefined);
        void action().then(
            (loaded) => {
                if (id && (!importing || !loaded))
                    triggerRefs.current.get(id)?.focus();
            }
        );
    }


    return {
        selection: { id: menuArticleId, position: menuPosition, setId: setMenuArticleId, setPosition: setMenuPosition },
        deletion: { target: deleteTarget, setTarget: setDeleteTarget },
        focus: { menuRef, triggerRefs },
        closeMenu,
        run,
        runFile,
    };
}

