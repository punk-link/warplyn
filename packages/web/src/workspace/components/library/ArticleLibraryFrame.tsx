import { LibraryFrameHeader } from "./LibraryFrameHeader.js";
import type { LibraryView } from "./contracts/library-view.js";
import { useLibraryFrameNavigation } from "./hooks/use-library-frame-navigation.js";
import { KEY_BINDING_COMMAND, type ArticleSummary, type KeyBindingOverrides } from "@skladno/shared";
import { useId, type ReactNode, type RefObject } from "react";
import { useIntl } from "react-intl";
import type { KeyBindingDispatcher } from "../../../key-bindings/dispatcher.js";
import { getShortcutHint } from "../../../key-bindings/shortcut-hint.js";
import { ArchiveIcon, ArticleIcon, CloseIcon, SearchIcon } from "../../../ui/icons.js";
import { Drawer, Field, IconButton } from "../../../ui/primitives.js";

import type { ArticleAttention } from "../../state/articles/attention/combine-article-attention.js";
import { LibraryFooter } from "./LibraryFooter.js";
import { PinnedArticleShortcuts } from "./PinnedArticleShortcuts.js";


export function ArticleLibraryFrame(
    { data, navigation, search, overlay, children }: {
        data: { collapsed: boolean; language: string | undefined; pinnedArticles: readonly ArticleSummary[];
            selectedArticleId: string | undefined; attention?: Record<string, ArticleAttention> };
        navigation: {
            selectArticle: (articleId: string) => void;
            setCollapsed: (value: boolean) => void;
            createBlank: () => Promise<unknown>;
            openStyleProfile: () => void;
            openSettings: () => void;
            dispatcher?: KeyBindingDispatcher;
            shortcutOverrides?: KeyBindingOverrides;
        };
        search: { query: string; setQuery: (value: string) => void };
        overlay: { menuRef: RefObject<HTMLDivElement>; modalOpen: boolean; dismissMenu: () => void };
        children: (view: LibraryView | undefined, close: () => void) => ReactNode;
    }
) {
    const { collapsed } = data;
    const { createBlank, dispatcher, shortcutOverrides } = navigation;
    const intl = useIntl();
    const frame = useLibraryFrameNavigation(collapsed, dispatcher, search, overlay);
    const { searchRef, close } = frame;
    const drawerId = useId();


    const searchField = <LibrarySearchField searchRef={searchRef} search={search} shortcutOverrides={shortcutOverrides} />;
    const newArticle = (
        <IconButton
            label={intl.formatMessage({ id: "navigation.newArticle" })}
            title={getShortcutHint(intl.formatMessage({ id: "navigation.newArticle" }), KEY_BINDING_COMMAND.NEW_ARTICLE, shortcutOverrides)}
            onClick={() => {
                close();
                void createBlank();
            }}
        >
            +
        </IconButton>
    );

    return <LibraryFrameSurface
        data={data}
        navigation={navigation}
        frame={{ ...frame, drawerId }}
        searchField={searchField}
        newArticle={newArticle}>{children}
    </LibraryFrameSurface>;
}


function LibrarySearchField(
    {
        searchRef,
        search,
        shortcutOverrides,
    }: {
        searchRef: RefObject<HTMLInputElement>;
        search: Parameters<typeof ArticleLibraryFrame>[0]["search"];
        shortcutOverrides?: KeyBindingOverrides;
    }
) {
    const intl = useIntl();

    return <div className="pl-3 pr-2 pt-3 pb-2">
        <div className="relative">
            <SearchIcon className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <Field
                ref={searchRef}
                className="min-h-9 py-1.5 pl-8 pr-2"
                aria-label={intl.formatMessage({ id: "navigation.searchArticles" })}
                title={getShortcutHint(intl.formatMessage({ id: "navigation.searchArticles" }), KEY_BINDING_COMMAND.SEARCH_ARTICLES, shortcutOverrides)}
                value={search.query}
                onChange={(event) => search.setQuery(event.target.value)}
                placeholder={intl.formatMessage({ id: "navigation.searchArticles" })} />
        </div>
    </div>;
}


function LibraryFrameDrawer(
    {
        drawerRef,
        close,
        drawerId,
        searchField,
        children,
        activeView,
    }: {
        drawerRef: RefObject<HTMLDivElement>;
        close: () => void;
        drawerId: string;
        searchField: ReactNode;
        children: Parameters<typeof ArticleLibraryFrame>[0]["children"];
        activeView: LibraryView;
    }
) {
    const intl = useIntl();
    const headingId = useId();
    const headings = { articles: "navigation.articles", search: "navigation.searchArticles", archive: "navigation.archive" } as const;
    const heading = intl.formatMessage({ id: activeView ? headings[activeView] : "navigation.articles" });


    return <Drawer
        className="absolute inset-y-0 left-full z-10 flex w-52 max-w-[calc(100vw-2.5rem)] flex-col !border-l-0 !bg-surface-supporting"
        aria-labelledby={headingId}>
        <div ref={drawerRef} className="flex min-h-0 flex-1 flex-col">
            <header className="flex min-h-18 items-center justify-between border-b border-border pl-4 pr-2">
                <h2 id={headingId} className="text-sm font-semibold">
                    {heading}
                </h2><IconButton label={intl.formatMessage({ id: "navigation.closeArticleLibrary" })} onClick={close}>
                    <CloseIcon className="size-4" />
                </IconButton>
            </header>
            <div id={drawerId} className="flex min-h-0 flex-1 flex-col">{searchField}{children(activeView, close)}</div>
        </div>
    </Drawer>;
}


function LibraryFrameContent(
    { data, selectArticle, frame, searchField, newArticle, shortcutOverrides, children }: {
        data: Parameters<typeof ArticleLibraryFrame>[0]["data"];
        selectArticle: (id: string) => void;
        frame: Pick<ReturnType<typeof useLibraryFrameNavigation>, "activeView" | "close" | "openView" | "triggerRef"> & { drawerId: string };
        searchField: ReactNode; newArticle: ReactNode; shortcutOverrides?: KeyBindingOverrides;
        children: Parameters<typeof ArticleLibraryFrame>[0]["children"];
    }
) {
    const intl = useIntl();
    const { collapsed, pinnedArticles, selectedArticleId } = data;
    const { activeView, drawerId, close, openView, triggerRef } = frame;


    function railButton(next: LibraryView, label: string, icon: ReactNode) {
        const title = next === "search" ? getShortcutHint(label, KEY_BINDING_COMMAND.SEARCH_ARTICLES, shortcutOverrides) : label;
        return <IconButton
            variant="quiet"
            label={label}
            title={title}
            data-library-view={next}
            aria-controls={activeView ? drawerId : undefined}
            aria-expanded={activeView === next}
            aria-pressed={activeView === next}
            onClick={(event) => openView(next, event.currentTarget)}>{icon}
        </IconButton>;
    }


    return <>
        {collapsed
            ? (
                <div className="flex shrink-0 flex-col items-center gap-1">
                    {newArticle}
                    {railButton("search", intl.formatMessage({ id: "navigation.searchArticles" }), <SearchIcon className="size-4" />)}
                    {railButton("articles", intl.formatMessage({ id: "navigation.articles" }), <ArticleIcon className="size-4" />)}
                    {railButton("archive", intl.formatMessage({ id: "navigation.archive" }), <ArchiveIcon className="size-4" />)}
                </div>
            )
            : <>{searchField}{children(undefined, close)}</>}
        {collapsed && (
            <PinnedArticleShortcuts
                attention={data.attention}
                articles={pinnedArticles}
                selectedArticleId={selectedArticleId}
                drawerOpen={Boolean(activeView)}
                onSelect={(articleId, trigger) => {
                    triggerRef.current = trigger;
                    close();
                    selectArticle(articleId);
                }} />
        )}
    </>;
}


function LibraryFrameSurface(
    {
        data,
        navigation,
        frame,
        searchField,
        newArticle,
        children,
    }: {
        data: Parameters<typeof ArticleLibraryFrame>[0]["data"];
        navigation: Parameters<typeof ArticleLibraryFrame>[0]["navigation"];
        frame: ReturnType<typeof useLibraryFrameNavigation> & { drawerId: string };
        searchField: ReactNode;
        newArticle: ReactNode;
        children: Parameters<typeof ArticleLibraryFrame>[0]["children"];
    }
) {
    const intl = useIntl();
    const { collapsed, language } = data;
    const { selectArticle, setCollapsed, openStyleProfile, openSettings, shortcutOverrides } = navigation;
    const { activeView, frameRef, triggerRef, close, openView, handleKeyDown, drawerId } = frame;

    return <aside
        ref={frameRef}
        data-workspace-panel="article-library"
        data-focus-area="library"
        onKeyDown={handleKeyDown}
        className={`relative flex h-full w-full flex-col border-r border-border bg-surface-supporting ${collapsed ? "px-0.5 pb-2" : ""}`}
        aria-label={intl.formatMessage({ id: "navigation.articleLibrary" })}>
        <LibraryFrameHeader
            collapsed={collapsed}
            setCollapsed={setCollapsed}
            close={close}
            newArticle={newArticle}
            shortcutOverrides={shortcutOverrides} />
        <LibraryFrameContent
            data={data}
            selectArticle={selectArticle}
            frame={{ activeView, drawerId, close, openView, triggerRef }}
            searchField={searchField}
            newArticle={newArticle}
            shortcutOverrides={shortcutOverrides}>{children}
        </LibraryFrameContent>
        <LibraryFooter
            collapsed={collapsed}
            language={language}
            shortcutOverrides={shortcutOverrides}
            actions={{ close, openSettings, openStyleProfile }} />
        <LibraryActiveDrawer frame={frame} searchField={searchField}>{children}</LibraryActiveDrawer>

    </aside>;
}


function LibraryActiveDrawer(
    {
        frame,
        searchField,
        children,
    }: {
        frame: ReturnType<typeof useLibraryFrameNavigation> & { drawerId: string };
        searchField: ReactNode;
        children: Parameters<typeof ArticleLibraryFrame>[0]["children"];
    }
) {
    const { activeView, drawerRef, close, drawerId } = frame;
    if (!activeView)
        return null;

    return (
        <LibraryFrameDrawer
            drawerRef={drawerRef}
            close={close}
            drawerId={drawerId}
            searchField={searchField}
            children={children}
            activeView={activeView} />
    );
}
