import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { type Article, type KeyBindingOverrides, type UpdateArticleInput } from "@skladno/shared";
import { Badge, Button, Dialog, Field, IconButton } from "../../ui/primitives.js";
import { FocusIcon, LeaveFocusIcon, MoreActionsIcon, SaveIcon } from "../../ui/icons.js";
import type { ArticleFilesState } from "../state/article-files-state.js";
import { useIntl } from "react-intl";
import type { Notifications } from "../../notifications/notifications.js";
import { getShortcutHint } from "../../key-bindings/shortcut-hint.js";
import { KEY_BINDING_COMMAND } from "@skladno/shared";


export function ArticleHeader(props: {
    article: Article;
    secondaryAction?: ReactNode;
    updateArticle: (articleId: string, input: UpdateArticleInput) => Promise<unknown>;
    save: () => Promise<unknown>;
    files?: Pick<ArticleFilesState, "pending" | "saveArticle" | "loadArticle">;
    remove: (articleId: string) => Promise<void>;
    setArchived?: (articleId: string, archived: boolean) => Promise<void>;
    groupCount?: number;
    focusMode: boolean;
    setFocusMode: (value: boolean) => void;
    notifyError?: Notifications["notifyError"];
    shortcutOverrides?: KeyBindingOverrides;
}) {
    return <LocalizedArticleHeader {...props} />;
}


function LocalizedArticleHeader({ article, secondaryAction, updateArticle, save, files, remove,
    setArchived = async () => undefined, groupCount = 1, focusMode, setFocusMode, notifyError,
    shortcutOverrides = {} }: Parameters<typeof ArticleHeader>[0]) {
    const intl = useIntl();
    const reportError = notifyError ?? (() => undefined);
    const [title, setTitle] = useState(article.title);
    const displayTitle = article.title.trim() || intl.formatMessage({ id: "article.defaultTitle" });
    const [editingTitle, setEditingTitle] = useState(false);
    const [deleteConfirmationOpen, setDeleteConfirmationOpen] = useState(false);
    const moreActions = useRef<HTMLButtonElement>(null);
    const moreActionsMenu = useRef<HTMLDivElement>(null);
    const [moreActionsOpen, setMoreActionsOpen] = useState(false);
    const [moreActionsPosition, setMoreActionsPosition] = useState<{ top: number; left: number }>();
    const [fileFocusTarget, setFileFocusTarget] = useState<HTMLElement>();
    const renameTimer = useRef<ReturnType<typeof setTimeout>>();
    const pendingTitle = useRef<string>();
    const selectedArticleId = useRef(article.id);

    useEffect(() => {
        if (files?.pending || !fileFocusTarget)
            return;

        fileFocusTarget.focus();
        setFileFocusTarget(undefined);
    }, [files?.pending, fileFocusTarget]);

    useEffect(() => {
        if (selectedArticleId.current === article.id)
            return;

        selectedArticleId.current = article.id;
        setTitle(article.title);
        setEditingTitle(false);
        setDeleteConfirmationOpen(false);
        pendingTitle.current = undefined;
        clearTimeout(renameTimer.current);
    }, [article.id, article.title]);

    useEffect(() => () => {
        clearTimeout(renameTimer.current);
    }, []);

    useLayoutEffect(() => {
        if (!moreActionsOpen || !moreActions.current || !moreActionsMenu.current)
            return;

        const updatePosition = () => {
            const anchor = moreActions.current;
            const menu = moreActionsMenu.current;
            if (!anchor || !menu)
                return;

            const rect = anchor.getBoundingClientRect();
            setMoreActionsPosition({
                top: Math.max(0, Math.min(rect.bottom + 4, window.innerHeight - menu.offsetHeight)),
                left: Math.max(0, Math.min(rect.right - menu.offsetWidth, window.innerWidth - menu.offsetWidth)),
            });
        };

        updatePosition();
        moreActionsMenu.current.querySelector<HTMLButtonElement>("[role=menuitem]:not(:disabled)")?.focus();
        window.addEventListener("resize", updatePosition);
        window.addEventListener("scroll", updatePosition, true);
        return () => {
            window.removeEventListener("resize", updatePosition);
            window.removeEventListener("scroll", updatePosition, true);
        };
    }, [moreActionsOpen]);

    useEffect(() => {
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
    }, [moreActionsOpen]);


    function persistTitle(value: string) {
        const nextTitle = value.trim();
        if (!nextTitle || nextTitle === article.title || nextTitle === pendingTitle.current)
            return;

        pendingTitle.current = nextTitle;
        void updateArticle(article.id, { title: nextTitle })
            .catch((error) => {
                setTitle(article.title);
                reportError(error, { fallbackMessage: intl.formatMessage({ id: "workspace.renameArticleFailed" }) });
            })
            .finally(() => {
                if (pendingTitle.current === nextTitle)
                    pendingTitle.current = undefined;
            });
    }


    function finishTitleEditing() {
        clearTimeout(renameTimer.current);
        persistTitle(title);
        setEditingTitle(false);
        if (!title.trim())
            setTitle(article.title);
    }


    async function confirmDelete() {
        try {
            await remove(article.id);
            setDeleteConfirmationOpen(false);
        } catch (error) {
            reportError(error, { fallbackMessage: intl.formatMessage({ id: "workspace.deleteArticleFailed" }) });
        }
    }


    async function archive() {
        try {
            await setArchived(article.id, !article.archived);
        } catch (error) {
            reportError(error, { fallbackMessage: intl.formatMessage({ id: "workspace.updateArticleFailed" }) });
        }
    }


    function handleHeaderKeyDown(event: KeyboardEvent<HTMLElement>) {
        const target = event.target instanceof HTMLElement ? event.target : undefined;
        if ((event.key !== "ArrowLeft" && event.key !== "ArrowRight") || target instanceof HTMLInputElement || target?.closest("dialog[open]"))
            return;

        const controls = [...event.currentTarget.querySelectorAll<HTMLButtonElement>("button")];
        const index = controls.indexOf(document.activeElement as HTMLButtonElement);
        if (index < 0)
            return;

        event.preventDefault();
        controls[(index + (event.key === "ArrowRight" ? 1 : controls.length - 1)) % controls.length]?.focus();
    }


    function closeMoreActions(restoreFocus = true) {
        setMoreActionsOpen(false);
        if (restoreFocus)
            requestAnimationFrame(() => moreActions.current?.focus());
    }


    return <header
        data-focus-area="article-header"
        onKeyDown={handleHeaderKeyDown}
        className="border-b border-border bg-surface"
        aria-label={intl.formatMessage({ id: "articleHeader.metadata" })}>
        <div className="flex min-h-12 items-center gap-2 overflow-x-auto px-4 py-1.5">
            <h1 className="min-w-0 flex-1 text-xl font-semibold tracking-tight">
                {editingTitle
                    ? (
                        <Field
                            autoFocus
                            aria-label={intl.formatMessage({ id: "articleHeader.title" })}
                            className="h-10 min-h-10 w-full px-2 text-xl font-semibold tracking-tight"
                            value={title}
                            onBlur={finishTitleEditing}
                            onChange={(event) => {
                                setTitle(event.target.value);
                                clearTimeout(renameTimer.current);
                                renameTimer.current = setTimeout(() => persistTitle(event.target.value), 500);
                            }}
                            onKeyDown={(event) => {
                                if (event.key === "Enter")
                                    event.currentTarget.blur();

                                if (event.key === "Escape") {
                                    clearTimeout(renameTimer.current);
                                    setTitle(article.title);
                                    setEditingTitle(false);
                                }
                            }} />
                    )
                    : (
                        <button
                            data-focus-area-entry
                            className="w-full truncate text-left hover:text-brand focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                            type="button"
                            aria-label={intl.formatMessage({ id: "articleHeader.rename" }, { articleTitle: displayTitle })}
                            onClick={() => setEditingTitle(true)}>{displayTitle}
                        </button>
                    )}
            </h1>
            {article.archived && <Badge className="shrink-0" tone="info">{intl.formatMessage({ id: "articleHeader.archived" })}</Badge>}
            <div className="flex shrink-0 items-center gap-1 text-xs" aria-label={intl.formatMessage({ id: "articleHeader.metadata" })}>
                {secondaryAction}
                <IconButton
                    variant="quiet"
                    label={intl.formatMessage({ id: "articleHeader.saveRevision" })}
                    title={getShortcutHint(intl.formatMessage({ id: "articleHeader.saveRevision" }), KEY_BINDING_COMMAND.SAVE_REVISION, shortcutOverrides)}
                    onClick={() => void save().catch(() => undefined)}>
                    <SaveIcon className="size-4" />
                </IconButton>
                <IconButton
                    ref={moreActions}
                    variant="quiet"
                    label={intl.formatMessage({ id: "articleHeader.moreActions" })}
                    title={intl.formatMessage({ id: "articleHeader.moreActions" })}
                    aria-haspopup="menu"
                    aria-expanded={moreActionsOpen}
                    onClick={() => setMoreActionsOpen((open) => !open)}>
                    <MoreActionsIcon className="size-4" />
                </IconButton>
                {moreActionsOpen && createPortal(<div
                    ref={moreActionsMenu}
                    style={moreActionsPosition}
                    role="menu"
                    aria-label={intl.formatMessage({ id: "articleHeader.moreActions" })}
                    className="fixed z-50 grid min-w-44 gap-1 rounded-panel border border-border bg-surface-raised p-1 shadow-raised"
                    onKeyDown={(event) => {
                        const items = [...event.currentTarget.querySelectorAll<HTMLButtonElement>("[role=menuitem]:not(:disabled)")];
                        const index = items.indexOf(document.activeElement as HTMLButtonElement);
                        if (event.key === "Tab")
                            closeMoreActions(false);

                        if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                            event.preventDefault();
                            items[(index + (event.key === "ArrowDown" ? 1 : items.length - 1)) % items.length]?.focus();
                        }

                        if (event.key === "Home" || event.key === "End") {
                            event.preventDefault();
                            items[event.key === "Home" ? 0 : items.length - 1]?.focus();
                        }
                    }}>
                    {files && <>
                        <Button
                            compact
                            variant="quiet"
                            className="w-full justify-start"
                            role="menuitem"
                            disabled={files.pending}
                            onClick={() => {
                                closeMoreActions();
                                void files.saveArticle().then(() => setFileFocusTarget(moreActions.current ?? undefined));
                            }}>
                            {intl.formatMessage({ id: "articleFiles.menuSave" })}
                        </Button>
                        <Button
                            compact
                            variant="quiet"
                            className="w-full justify-start"
                            role="menuitem"
                            disabled={files.pending}
                            onClick={() => {
                                closeMoreActions();
                                void files.loadArticle().then((loaded) => {
                                    if (!loaded)
                                        setFileFocusTarget(moreActions.current ?? undefined);
                                });
                            }}>
                            {intl.formatMessage({ id: "articleFiles.menuLoad" })}
                        </Button>
                        <div role="separator" aria-orientation="horizontal" className="mx-2 border-t border-border" />
                    </>}
                    <Button
                        compact
                        variant="quiet"
                        className="w-full justify-start"
                        role="menuitem"
                        onClick={() => {
                            closeMoreActions();
                            void archive();
                        }}>
                        {intl.formatMessage({ id: article.archived ? "articleHeader.unarchiveArticle" : "articleHeader.archiveArticle" })}
                    </Button>
                    <Button
                        compact
                        variant="quiet"
                        className="w-full justify-start"
                        role="menuitem"
                        onClick={() => {
                            closeMoreActions();
                            setDeleteConfirmationOpen(true);
                        }}>
                        {intl.formatMessage({ id: "articleHeader.deleteArticle" })}
                    </Button>
                </div>, document.body)}
                <IconButton
                    variant="quiet"
                    label={intl.formatMessage({ id: focusMode ? "articleHeader.leaveFocusMode" : "articleHeader.focusMode" })}
                    title={getShortcutHint(intl.formatMessage({ id: focusMode ? "articleHeader.leaveFocusMode" : "articleHeader.focusMode" }), KEY_BINDING_COMMAND.TOGGLE_FOCUS_MODE, shortcutOverrides)}
                    onClick={() => setFocusMode(!focusMode)}>
                    {focusMode ? <LeaveFocusIcon className="size-4" /> : <FocusIcon className="size-4" />}
                </IconButton>

            </div>
        </div>
        {deleteConfirmationOpen && (
            <Dialog
                className="w-full max-w-[calc(100vw-2rem)] sm:max-w-3xl"
                open
                aria-labelledby="delete-article-title"
                onCancel={(event) => {
                    event.preventDefault();
                    setDeleteConfirmationOpen(false);
                }}>
                <h2 id="delete-article-title" className="text-lg font-semibold">{intl.formatMessage({ id: "articleHeader.deleteConfirmationTitle" })}</h2>
                <p className="mt-2 text-sm leading-6 text-muted">
                    {intl.formatMessage({ id: "articleHeader.deleteGroupConfirmationDescription" }, { articleTitle: displayTitle, count: groupCount })}
                </p>
                <div className="mt-5 flex justify-end gap-2">
                    <Button variant="secondary" autoFocus onClick={() => setDeleteConfirmationOpen(false)}>
                        {intl.formatMessage({ id: "editor.cancel" })}
                    </Button>
                    <Button variant="danger" onClick={() => void confirmDelete()}>{intl.formatMessage({ id: "articleHeader.confirmDeleteArticle" })}</Button>
                </div>
            </Dialog>
        )}
    </header>;
}
