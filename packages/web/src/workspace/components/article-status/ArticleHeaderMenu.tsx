import { createPortal } from "react-dom";
import { useIntl } from "react-intl";
import { Button } from "../../../ui/primitives.js";
import type { ArticleFilesState } from "../../state/articles/files/article-files-state.js";
import type { useArticleActionsMenu } from "../hooks/use-article-actions-menu.js";


export function ArticleHeaderMenu(
    {
        state,
        files,
        rememberFileFocus,
        archive,
        requestDelete,
        archived,
    }: {
        state: ReturnType<typeof useArticleActionsMenu>;
        files?: Pick<ArticleFilesState, "pending" | "saveArticle" | "loadArticle">;
        rememberFileFocus: () => void;
        archive: () => Promise<void>;
        requestDelete: () => void;
        archived?: boolean;
    }
) {
    const intl = useIntl();
    return createPortal(
        <div
            ref={state.moreActionsMenu}
            style={state.moreActionsPosition}
            role="menu"
            aria-label={intl.formatMessage({ id: "articleHeader.moreActions" })}
            className="fixed z-50 grid min-w-44 gap-1 rounded-panel border border-border bg-surface-raised p-1 shadow-raised"
            onKeyDown={(event) => {
                const items = [
                    ...event.currentTarget.querySelectorAll<HTMLButtonElement>("[role=menuitem]:not(:disabled)"),
                ];
                const index = items.indexOf(document.activeElement as HTMLButtonElement);
                if (event.key === "Tab")
                    state.closeMoreActions(false);

                if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                    event.preventDefault();
                    items[(index + (event.key === "ArrowDown" ? 1 : items.length - 1)) % items.length]?.focus();
                }

                if (event.key === "Home" || event.key === "End") {
                    event.preventDefault();
                    items[event.key === "Home" ? 0 : items.length - 1]?.focus();
                }
            }}
        >
            {files && (
                <ArticleFileMenuItems
                    files={files}
                    close={state.closeMoreActions}
                    rememberFileFocus={rememberFileFocus}
                />
            )}
            <ArticleArchiveMenuItem archived={archived} close={state.closeMoreActions} archive={archive} />
            <Button
                compact
                variant="quiet"
                className="w-full justify-start"
                role="menuitem"
                onClick={() => {
                    state.closeMoreActions();
                    requestDelete();
                }}
            >
                {intl.formatMessage({ id: "articleHeader.deleteArticle" })}
            </Button>
        </div>,
        document.body,
    );
}


function ArticleFileMenuItems(
    {
        files,
        close,
        rememberFileFocus,
    }: {
        files: Pick<ArticleFilesState, "pending" | "saveArticle" | "loadArticle">;
        close: () => void;
        rememberFileFocus: () => void;
    }
) {
    const intl = useIntl();
    return (
        <>
            <Button
                compact
                variant="quiet"
                className="w-full justify-start"
                role="menuitem"
                disabled={files.pending}
                onClick={() => {
                    close();
                    void files.saveArticle().then(() => rememberFileFocus());
                }}
            >
                {intl.formatMessage({ id: "articleFiles.menuSave" })}
            </Button>
            <Button
                compact
                variant="quiet"
                className="w-full justify-start"
                role="menuitem"
                disabled={files.pending}
                onClick={() => {
                    close();
                    void files.loadArticle().then(
                        (loaded) => {
                            if (!loaded)
                                rememberFileFocus();
                        }
                    );
                }}
            >
                {intl.formatMessage({ id: "articleFiles.menuLoad" })}
            </Button>
            <div role="separator" aria-orientation="horizontal" className="mx-2 border-t border-border" />
        </>
    );
}


function ArticleArchiveMenuItem({ archived, close, archive }: { archived?: boolean; close: () => void; archive: () => Promise<void> }) {
    const intl = useIntl();

    return <Button
        compact
        variant="quiet"
        className="w-full justify-start"
        role="menuitem"
        onClick={() => {
            close();
            void archive();
        }}
    >
        {intl.formatMessage(
            {
                id: archived ? "articleHeader.unarchiveArticle" : "articleHeader.archiveArticle",
            }
        )}
    </Button>;
}
