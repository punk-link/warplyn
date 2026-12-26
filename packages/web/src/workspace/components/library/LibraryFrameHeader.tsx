

import { KEY_BINDING_COMMAND, type KeyBindingOverrides } from "@skladno/shared";
import { type ReactNode } from "react";
import { useIntl } from "react-intl";

import { getShortcutHint } from "../../../key-bindings/shortcut-hint.js";

import { IconButton } from "../../../ui/primitives.js";
import { WarplynIcon } from "../../../ui/WarplynIcon.js";


export function LibraryFrameHeader(
    {
        collapsed,
        setCollapsed,
        close,
        newArticle,
        shortcutOverrides,
    }: {
        collapsed: boolean;
        setCollapsed: (value: boolean) => void;
        close: () => void;
        newArticle: ReactNode;
        shortcutOverrides?: KeyBindingOverrides;
    }
) {
    const intl = useIntl();

    return (
        <header
            className={
                collapsed
                    ? "flex min-h-18 shrink-0 items-center justify-center border-b border-transparent"
                    : "flex min-h-18 shrink-0 items-center justify-between border-b border-border pl-4 pr-2"
            }
        >
            {collapsed ? (
                <IconButton
                    className="text-base font-semibold text-brand"
                    label={intl.formatMessage({ id: "navigation.expandArticleLibrary" })}
                    onClick={() => {
                        close();
                        setCollapsed(false);
                    }}
                >
                    <WarplynIcon />
                </IconButton>
            ) : (
                <>
                    <span className="flex items-center gap-2 text-base font-semibold text-brand">
                        <WarplynIcon />
                        Warplyn
                    </span>
                    <ExpandedLibraryControls newArticle={newArticle} setCollapsed={setCollapsed} shortcutOverrides={shortcutOverrides} />
                </>
            )}
        </header>
    );
}


function ExpandedLibraryControls(
    {
        newArticle,
        setCollapsed,
        shortcutOverrides,
    }: {
        newArticle: ReactNode;
        setCollapsed: (value: boolean) => void;
        shortcutOverrides?: KeyBindingOverrides;
    }
) {
    const intl = useIntl();

    return <div className="flex items-center gap-1">
        {newArticle}
        <IconButton
            label={intl.formatMessage({ id: "navigation.collapseArticleLibrary" })}
            title={getShortcutHint(
                intl.formatMessage({ id: "navigation.collapseArticleLibrary" }),
                KEY_BINDING_COMMAND.TOGGLE_ARTICLE_LIBRARY,
                shortcutOverrides,
            )}
            onClick={() => setCollapsed(true)}
        >
            ‹
        </IconButton>
    </div>;
}
