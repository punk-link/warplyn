import { handlePinnedArticleDrop } from "./handle-pinned-article-drop.js";
import { LibraryDeletionConfirmation } from "./LibraryDeletionConfirmation.js";
import { type ArticleSummary, type KeyBindingOverrides } from "@skladno/shared";
import { useState } from "react";
import type { KeyBindingDispatcher } from "../../../key-bindings/dispatcher.js";
import type { Notifications } from "../../../notifications/contracts/notifications.js";
import { DisclosureRegion } from "../../../ui/primitives.js";
import type { ArticleFilesState } from "../../state/articles/files/article-files-state.js";
import { combineArticleAttention, hasDismissibleArticleAttention, type ArticleAttention } from "../../state/articles/attention/combine-article-attention.js";
import { ArticleLibraryFrame } from "./ArticleLibraryFrame.js";
import { ArticleLibraryNavigation } from "./ArticleLibraryNavigation.js";
import { ArticleLibraryRowLabel } from "./ArticleLibraryRowLabel.js";
import { ArticleLibraryRowMenu } from "./ArticleLibraryRowMenu.js";
import { useArticleLibraryMenu } from "./hooks/use-article-library-menu.js";
import { useArticleLibraryTree, type ArticleLibraryTree } from "./hooks/use-article-library-tree.js";


interface ArticleLibraryData {
    attention?: Record<string, ArticleAttention>;
    articles: ArticleSummary[];
    selectedArticleId: string | undefined;
    collapsed: boolean;
    language: string | undefined;
}


interface ArticleLibraryActions {
    selectArticle: (articleId: string) => void;
    setCollapsed: (value: boolean) => void;
    createBlank: () => Promise<unknown>;
    openStyleProfile: () => void;
    openSettings: () => void;
    dispatcher?: KeyBindingDispatcher;
    shortcutOverrides?: KeyBindingOverrides;
}


interface ArticleLibraryMutations {
    regenerateTitle?: (articleId: string) => Promise<void>;
    clearNotification?: (articleId: string) => void;
    remove?: (articleId: string) => Promise<void>;
    setArchived?: (articleId: string, archived: boolean) => Promise<void>;
    setPinned?: (articleId: string, pinned: boolean) => Promise<void>;
    reorderPinned?: (articleIds: string[]) => Promise<void>;
    notifyError?: Notifications["notifyError"];
}


export function ArticleLibraryPanel(
    { data, navigation, mutations, files, responsiveCollapsed }: {
        data: ArticleLibraryData;
        navigation: ArticleLibraryActions;
        mutations: ArticleLibraryMutations;
        files?: Pick<ArticleFilesState, "pending" | "saveArticle" | "loadArticle">;
        responsiveCollapsed?: boolean;
    }
) {
    const { articles, selectedArticleId } = data;
    const collapsed = responsiveCollapsed ?? data.collapsed;
    const { selectArticle } = navigation;
    const { remove, setArchived, setPinned, reorderPinned, notifyError } = mutations;

    const [query, setQuery] = useState("");
    const menu = useArticleLibraryMenu(notifyError);
    const tree = useArticleLibraryTree(articles, selectedArticleId, query);
    const [archiveDisclosure, setArchiveDisclosure] = useState<{ rootId: string | undefined; open: boolean }>();
    const archivedSelected = tree.archivedRoots.some((article) => article.id === tree.expandedRootId);
    const archivedOpen = archiveDisclosure?.rootId === tree.expandedRootId
        ? archiveDisclosure?.open ?? archivedSelected
        : archivedSelected;


    const [draggedArticleId, setDraggedArticleId] = useState<string>();


    function movePinned(article: ArticleSummary, direction: -1 | 1) {
        const index = tree.pinnedRoots.findIndex((item) => item.id === article.id);
        const nextIndex = index + direction;
        if (index < 0 || nextIndex < 0 || nextIndex >= tree.pinnedRoots.length || !reorderPinned)
            return;

        const next = [...tree.pinnedRoots];
        [next[index], next[nextIndex]] = [next[nextIndex]!, next[index]!];
        menu.run(() => reorderPinned(next.map((item) => item.id)));
    }


    function handleMenuKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
        const items = [...(menu.focus.menuRef.current?.querySelectorAll<HTMLButtonElement>("[role=menuitem]:not(:disabled)") ?? [])];
        const index = items.indexOf(document.activeElement as HTMLButtonElement);
        if (event.key === "Escape") {
            event.preventDefault();
            menu.closeMenu();
        }

        if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            items[(index + (event.key === "ArrowDown" ? 1 : items.length - 1)) % items.length]?.focus();
        }
    }


    function renderArticleMenu(article: ArticleSummary, canClearNotification: boolean, canReorder: boolean) {
        if (menu.selection.id !== article.id)
            return null;

        return (
            <ArticleLibraryRowMenu
                article={article}
                anchor={menu.focus.triggerRefs.current.get(article.id)}
                pointerPosition={menu.selection.position}
                clearNotification={canClearNotification ? mutations.clearNotification : undefined}
                regenerateTitle={mutations.regenerateTitle}
                canReorder={canReorder}
                pinnedRoots={tree.pinnedRoots}
                menuRef={menu.focus.menuRef}
                handleMenuKeyDown={handleMenuKeyDown}
                movePinned={movePinned}
                run={menu.run}
                setDeleteTarget={menu.deletion.setTarget}
                closeMenu={menu.closeMenu}
                setPinned={setPinned}
                setArchived={setArchived}
                files={files}
                runFile={menu.runFile} />
        );
    }


    function getRowAttention(article: ArticleSummary, expanded: boolean) {
        return combineArticleAttention(
            [data.attention?.[article.id], ...(!expanded ? tree.getChildArticles(article.id).map((item) => data.attention?.[item.id]) : [])]
        );
    }


    const renderArticleRow = (
        { article, child = false, childCount = 0, expanded = false, hidden = false, close }: {
            article: ArticleSummary;
            child?: boolean;
            childCount?: number;
            expanded?: boolean;
            hidden?: boolean;
            close: () => void;
        }
    ) => {
        const selectedRow = article.id === selectedArticleId;


        const canReorder = !child && article.pinOrder !== undefined && !article.archived;
        const canClearNotification = [article, ...tree.getChildArticles(article.id)]
            .some((item) => hasDismissibleArticleAttention(data.attention?.[item.id]));

        return <div
            key={article.id}
            draggable={canReorder}
            onDragStart={() => setDraggedArticleId(article.id)}
            onDragOver={(event) => canReorder && event.preventDefault()}
            onDrop={(event) => handlePinnedArticleDrop(event, article, draggedArticleId, tree.pinnedRoots, reorderPinned, menu.run)}>
            <button
                data-library-article
                data-focus-area-entry={selectedRow || undefined}
                ref={(element) => {
                    if (element)
                        menu.focus.triggerRefs.current.set(article.id, element);
                }}
                type="button"
                onClick={() => {
                    selectArticle(article.id);
                    close();
                }}
                onContextMenu={(event) => {
                    event.preventDefault();
                    menu.selection.setPosition({ x: event.clientX, y: event.clientY });
                    menu.selection.setId(article.id);
                }}
                onKeyDown={(event) => {
                    if (event.key === "ContextMenu" || (event.shiftKey && event.key === "F10")) {
                        event.preventDefault();
                        menu.selection.setPosition(undefined);
                        menu.selection.setId(article.id);
                    }
                }}
                className={getArticleLibraryRowClassName(child, selectedRow, Boolean(article.archived))}
                aria-current={selectedRow ? "page" : undefined}
                aria-expanded={childCount > 0 ? expanded : undefined}
                tabIndex={hidden ? -1 : undefined}>
                <ArticleLibraryRowLabel
                    attention={getRowAttention(article, expanded)}
                    article={article}
                    child={child}
                    childCount={childCount}
                    expanded={expanded} />
            </button>
            {renderArticleMenu(article, canClearNotification, canReorder)}
        </div>;
    };

    const renderRoots = (items: ArticleSummary[], close: () => void) => (
        items.filter((article) => !query || tree.isArticleMatch(article) || tree.getChildArticles(article.id).some(tree.isArticleMatch)).map(
            (article) => {
                const nested = tree.getChildArticles(article.id).filter((child) => !query || tree.isArticleMatch(article) || tree.isArticleMatch(child));
                const expanded = Boolean(query) || article.id === tree.expandedRootId;
                return <div key={article.id}>
                    {renderArticleRow({ article, childCount: nested.length, expanded, close })}
                    {nested.length > 0 && (
                        <DisclosureRegion expanded={expanded} duration="150" inertWhenCollapsed={false}>
                            <div className="space-y-0.5">
                                {nested.map((child) => renderArticleRow({ article: child, child: true, hidden: !expanded, close }))}
                            </div>
                        </DisclosureRegion>
                    )}
                </div>;
            }
        )
    );

    const groupCount = menu.deletion.target && !menu.deletion.target.sourceArticleId ? tree.getChildArticles(menu.deletion.target.id).length + 1 : 1;


    return <>
        <ArticleLibraryFrame
            data={createLibraryFrameData(data, collapsed, tree)}
            navigation={navigation}
            search={{ query, setQuery }}
            overlay={{ menuRef: menu.focus.menuRef, modalOpen: Boolean(menu.deletion.target), dismissMenu: () => menu.selection.setId(undefined) }}>
            {(view, close) => {
                const archiveOnly = view === "archive";
                const visiblePinned = archiveOnly ? [] : tree.pinnedRoots;
                const visibleRecent = archiveOnly ? [] : tree.recentRoots;
                const visibleArchived = view === "articles" && !query ? [] : tree.archivedRoots;
                const archivedContent = renderRoots(visibleArchived, close);
                const empty = [...visiblePinned, ...visibleRecent, ...visibleArchived].every(
                    (article) => !tree.isArticleMatch(article) && !tree.getChildArticles(article.id).some(tree.isArticleMatch)
                );

                return <ArticleLibraryNavigation
                    pinnedRoots={visiblePinned}
                    recentRoots={visibleRecent}
                    archivedRoots={visibleArchived}
                    archivedOpen={archivedOpen}
                    setArchivedOpen={(update) => setArchiveDisclosure({ rootId: tree.expandedRootId, open: update(archivedOpen) })}
                    query={query}
                    archivedContent={archivedContent}
                    empty={empty}
                    renderRoots={(items) => renderRoots(items, close)}
                    archiveOnly={archiveOnly} />;
            }}
        </ArticleLibraryFrame>
        <LibraryDeletionConfirmation
            target={menu.deletion.target}
            groupCount={groupCount}
            remove={remove}
            close={() => menu.deletion.setTarget(undefined)}
            run={menu.run} />
    </>;
}


function createLibraryFrameData(data: ArticleLibraryData, collapsed: boolean, tree: ArticleLibraryTree) {
    return {
        collapsed,
        language: data.language,
        pinnedArticles: tree.pinnedRoots,
        selectedArticleId: data.selectedArticleId,
        attention: Object.fromEntries(
            tree.roots.map(
                (article) => [
                    article.id,
                    combineArticleAttention(
                        [data.attention?.[article.id], ...tree.getChildArticles(article.id).map((item) => data.attention?.[item.id]),]
                    )
                ]
            )
        )
    };
}


function getArticleLibraryRowClassName(child: boolean, selectedRow: boolean, archived: boolean): string {
    let tone = child ? "text-muted hover:bg-surface-raised" : "text-ink/85 hover:bg-surface-raised";
    if (selectedRow)
        tone = "bg-brand-soft text-ink";

    const compact = archived ? "min-h-9 " : "";

    return compact + `${child ? "ml-4 w-[calc(100%-1rem)] border-l border-border py-1" : "w-full py-1.5"} ` +
                    "rounded-panel px-2 text-left transition-colors focus-visible:outline-2 " +
                    `focus-visible:outline-focus focus-visible:-outline-offset-2 ${tone}`;
}
