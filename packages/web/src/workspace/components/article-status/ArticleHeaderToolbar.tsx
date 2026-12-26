import { useIntl } from "react-intl";
import type { ReactNode } from "react";
import { KEY_BINDING_COMMAND, type KeyBindingOverrides } from "@skladno/shared";
import { getShortcutHint } from "../../../key-bindings/shortcut-hint.js";
import { FocusIcon, LeaveFocusIcon, MoreActionsIcon, SaveIcon } from "../../../ui/icons.js";
import { IconButton } from "../../../ui/primitives.js";
import { ArticleHeaderMenu } from "./ArticleHeaderMenu.js";


export function ArticleHeaderToolbar(
    {
        secondaryAction,
        save,
        shortcutOverrides,
        focusMode,
        setFocusMode,
        menu,
    }: {
        secondaryAction?: ReactNode;
        save: () => Promise<unknown>;
        shortcutOverrides: KeyBindingOverrides;
        focusMode: boolean;
        setFocusMode: (value: boolean) => void;
        menu: Parameters<typeof ArticleHeaderMenu>[0];
    }
) {
    const intl = useIntl();
    const actionsMenu = menu.state;
    return (
        <div
            className="flex shrink-0 items-center gap-1 text-xs"
            aria-label={intl.formatMessage({ id: "articleHeader.metadata" })}
        >
            {secondaryAction}
            <IconButton
                variant="quiet"
                label={intl.formatMessage({ id: "articleHeader.saveRevision" })}
                title={getShortcutHint(
                    intl.formatMessage({ id: "articleHeader.saveRevision" }),
                    KEY_BINDING_COMMAND.SAVE_REVISION,
                    shortcutOverrides,
                )}
                onClick={() => void save().catch(() => undefined)}
            >
                <SaveIcon className="size-4" />
            </IconButton>
            <IconButton
                ref={actionsMenu.moreActions}
                variant="quiet"
                label={intl.formatMessage({ id: "articleHeader.moreActions" })}
                title={intl.formatMessage({ id: "articleHeader.moreActions" })}
                aria-haspopup="menu"
                aria-expanded={actionsMenu.moreActionsOpen}
                onClick={() => actionsMenu.setMoreActionsOpen((open) => !open)}
            >
                <MoreActionsIcon className="size-4" />
            </IconButton>
            {actionsMenu.moreActionsOpen && <ArticleHeaderMenu {...menu} />}
            <ArticleFocusControl focusMode={focusMode} setFocusMode={setFocusMode} shortcutOverrides={shortcutOverrides} />
        </div>
    );
}


function ArticleFocusControl(
    {
        focusMode,
        setFocusMode,
        shortcutOverrides,
    }: Pick<Parameters<typeof ArticleHeaderToolbar>[0], "focusMode" | "setFocusMode" | "shortcutOverrides">
) {
    const intl = useIntl();

    return <IconButton
        variant="quiet"
        label={intl.formatMessage(
            {
                id: focusMode ? "articleHeader.leaveFocusMode" : "articleHeader.focusMode",
            }
        )}
        title={getShortcutHint(
            intl.formatMessage({ id: focusMode ? "articleHeader.leaveFocusMode" : "articleHeader.focusMode" }),
            KEY_BINDING_COMMAND.TOGGLE_FOCUS_MODE,
            shortcutOverrides,
        )}
        onClick={() => setFocusMode(!focusMode)}
    >
        {focusMode ? <LeaveFocusIcon className="size-4" /> : <FocusIcon className="size-4" />}
    </IconButton>;
}
