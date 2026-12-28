import type { Article, DesktopUpdateClient } from "@skladno/shared";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { IntlProvider } from "react-intl";
import { afterEach, describe, expect, it, vi } from "vitest";
import { messages } from "../../../../src/i18n/messages.js";
import { getMessage } from "../../../i18n/test-message.js";
import { NotificationProvider } from "../../../../src/notifications/NotificationProvider.js";
import { ArticleLibraryPanel as RenderArticleLibraryPanel } from "../../../../src/workspace/components/library/ArticleLibraryPanel.js";


function ArticleLibraryPanel(
    {
        articles,
        selectedArticleId,
        selectArticle,
        collapsed,
        setCollapsed,
        createBlank,
        openStyleProfile,
        openSettings,
        language,
        dispatcher,
        shortcutOverrides,
        remove,
        setArchived,
        setPinned,
        reorderPinned,
        notifyError,
    }: {
        articles: Article[];
        selectedArticleId: string | undefined;
        selectArticle: (articleId: string) => void;
        collapsed: boolean;
        setCollapsed: (value: boolean) => void;
        createBlank: () => Promise<unknown>;
        openStyleProfile: () => void;
        openSettings: () => void;
        language: string | undefined;
        dispatcher?: Parameters<typeof RenderArticleLibraryPanel>[0]["navigation"]["dispatcher"];
        shortcutOverrides?: Parameters<typeof RenderArticleLibraryPanel>[0]["navigation"]["shortcutOverrides"];
        remove?: (articleId: string) => Promise<void>;
        setArchived?: (articleId: string, archived: boolean) => Promise<void>;
        setPinned?: (articleId: string, pinned: boolean) => Promise<void>;
        reorderPinned?: (articleIds: string[]) => Promise<void>;
        notifyError?: Parameters<typeof RenderArticleLibraryPanel>[0]["mutations"]["notifyError"];
    }
) {
    return <NotificationProvider><RenderArticleLibraryPanel
        data={{ articles, selectedArticleId, collapsed, language }}
        navigation={{ selectArticle, setCollapsed, createBlank, openStyleProfile, openSettings, dispatcher, shortcutOverrides }}
        mutations={{ remove, setArchived, setPinned, reorderPinned, notifyError }} />
    </NotificationProvider>;
}


// Product scenarios: workspace.library-management


const source: Article = {
    id: "source",
    title: "Mother Article",
    language: "en",
    currentRevisionId: "source-revision",
    currentRevision: { id: "source-revision", articleId: "source", content: "Source", provenance: { kind: "initial" }, createdAt: "2026-01-01T00:00:00.000Z" },
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
};


describe(
    "ArticleLibraryPanel",
    () => {
        afterEach(
            () => {
                cleanup();
                window.skladnoUpdates = undefined;
            }
        );


        it(
            "uses the same brand icon in the expanded library and accessible expand button",
            async () => {
                const user = userEvent.setup();
                const setCollapsed = vi.fn();
                const panel = (collapsed: boolean) => (
                    <IntlProvider locale="en" messages={messages}>
                        <ArticleLibraryPanel
                            articles={[]}
                            selectedArticleId={undefined}
                            selectArticle={vi.fn()}
                            collapsed={collapsed}
                            setCollapsed={setCollapsed}
                            createBlank={vi.fn()}
                            openStyleProfile={vi.fn()}
                            openSettings={vi.fn()}
                            language="en" />
                    </IntlProvider>
                );
                const { container, rerender } = render(panel(false));
                const expandedIcon = container.querySelector("header img");
                expect(expandedIcon?.getAttribute("src")).toContain("warplyn-light.svg");
                expect(expandedIcon?.classList.contains("dark:hidden")).toBe(true);
                const darkIcon = container.querySelector("header img.hidden");
                expect(darkIcon?.getAttribute("src")).toContain("warplyn.svg");
                expect(darkIcon?.classList.contains("dark:block")).toBe(true);
                expect(expandedIcon?.getAttribute("alt")).toBe("");
                const iconSource = expandedIcon?.getAttribute("src");

                rerender(panel(true));
                const expand = screen.getByRole("button", { name: getMessage("navigation.expandArticleLibrary") });
                expect(expand.querySelector("img")?.getAttribute("src")).toBe(iconSource);
                expect(expand.querySelector("img.hidden")?.getAttribute("src")).toBe(darkIcon?.getAttribute("src"));
                expect(expand.textContent).not.toContain("S");
                await user.click(expand);
                expect(setCollapsed).toHaveBeenCalledWith(false);
            }
        );

        it(
            "lists translation Articles beneath their source and keeps them selectable during search",
            async () => {
                const user = userEvent.setup();
                const selectArticle = vi.fn();
                const translation: Article = { ...source, id: "translation", title: "Spanish edition", language: "es", sourceArticleId: source.id, sourceRevisionId: source.currentRevisionId, sourceRevisionNumber: 1 };
                const other: Article = { ...source, id: "other", title: "Other Article" };
                const otherTranslation: Article = { ...translation, id: "other-translation", title: "Other Spanish edition", sourceArticleId: other.id };
                render(
                    <IntlProvider locale="en" messages={messages}>
                        <ArticleLibraryPanel
                            articles={[translation, source, otherTranslation, other]}
                            selectedArticleId={source.id}
                            selectArticle={selectArticle}
                            collapsed={false}
                            setCollapsed={vi.fn()}
                            createBlank={vi.fn()}
                            openStyleProfile={vi.fn()}
                            openSettings={vi.fn()}
                            language="en" />
                    </IntlProvider>
                );

                const motherArticlePattern = /Mother Article/;
                const sourceButton = screen.getByRole("button", { name: motherArticlePattern });
                const spanishEditionPattern = /Spanish edition/;
                const translationButton = screen.getByRole("button", { name: spanishEditionPattern });
                const otherArticlePattern = /Other Article/;
                const otherButton = screen.getByRole("button", { name: otherArticlePattern });
                expect(screen.getByText("Mother Article").title).toBe("Mother Article");
                expect(screen.getByText("Mother Article").classList.contains("truncate")).toBe(true);
                expect(sourceButton.classList.contains("py-1.5")).toBe(true);
                expect(sourceButton.dataset.focusAreaEntry).toBe("true");
                expect(translationButton.classList.contains("py-1")).toBe(true);
                expect(screen.getByText("Spanish edition").classList.contains("text-xs")).toBe(true);
                expect(sourceButton.getAttribute("aria-expanded")).toBe("true");
                expect(otherButton.getAttribute("aria-expanded")).toBe("false");
                const collapsedSpanishEditionPattern = /Other Spanish edition/;
                expect(screen.queryByRole("button", { name: collapsedSpanishEditionPattern })).toBeNull();
                expect(otherButton.querySelector("svg")?.classList.contains("transition-transform")).toBe(true);
                expect(screen.getByText("Other Spanish edition").closest("[aria-hidden]")?.classList.contains("grid-rows-[0fr]")).toBe(true);
                expect(sourceButton.compareDocumentPosition(translationButton) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
                await user.type(screen.getByRole("textbox", { name: getMessage("navigation.searchArticles") }), "Other Spanish");
                const expandedSpanishEditionPattern = /Other Spanish edition/;
                await user.click(screen.getByRole("button", { name: expandedSpanishEditionPattern }));
                expect(screen.getByRole("button", { name: otherArticlePattern })).toBeTruthy();
                expect(selectArticle).toHaveBeenCalledWith("other-translation");
            }
        );


        it(
            "updates grouped children and their order when the Article list changes",
            () => {
                const other: Article = { ...source, id: "other", title: "Other Article" };
                const translation: Article = { ...source, id: "translation", title: "Spanish edition", sourceArticleId: source.id };
                const added: Article = { ...translation, id: "added", title: "Portuguese edition" };
                const panel = (articles: Article[], selectedArticleId = source.id) => (
                    <IntlProvider locale="en" messages={messages}>
                        <ArticleLibraryPanel
                            articles={articles}
                            selectedArticleId={selectedArticleId}
                            selectArticle={vi.fn()}
                            collapsed={false}
                            setCollapsed={vi.fn()}
                            createBlank={vi.fn()}
                            openStyleProfile={vi.fn()}
                            openSettings={vi.fn()}
                            language="en" />
                    </IntlProvider>
                );
                const { rerender } = render(panel([source, translation, other]));
                const spanishEditionPattern = /Spanish edition/;
                expect(screen.getByRole("button", { name: spanishEditionPattern })).toBeTruthy();

                rerender(panel([source, added, translation, other]));
                const portugueseEditionPattern = /Portuguese edition/;
                const first = screen.getByRole("button", { name: portugueseEditionPattern });
                const secondSpanishEditionPattern = /Spanish edition/;
                const second = screen.getByRole("button", { name: secondSpanishEditionPattern });
                expect(first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

                rerender(panel([source, { ...translation, sourceArticleId: other.id }, other]));
                expect(screen.queryByRole("button", { name: portugueseEditionPattern })).toBeNull();
                expect(screen.queryByRole("button", { name: secondSpanishEditionPattern })).toBeNull();
                const motherArticlePattern = /Mother Article/;
                expect(screen.getByRole("button", { name: motherArticlePattern }).hasAttribute("aria-expanded")).toBe(false);

                rerender(panel([source, { ...translation, sourceArticleId: other.id }, other], other.id));
                const otherArticlePattern = /Other Article/;
                const otherButton = screen.getByRole("button", { name: otherArticlePattern });
                const movedSpanishEditionPattern = /Spanish edition/;
                const moved = screen.getByRole("button", { name: movedSpanishEditionPattern });
                expect(otherButton.compareDocumentPosition(moved) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
            }
        );


        it.each(["source", "translation"])(
            "opens Archive for selected archived Article %s and permits explicit collapse",
            (selectedArticleId) => {
                const archived = { ...source, archived: true };
                const translation: Article = { ...archived, id: "translation", title: "Spanish edition", sourceArticleId: source.id };
                const panel = (selected: string | undefined) => (
                    <IntlProvider locale="en" messages={messages}>
                        <ArticleLibraryPanel
                            articles={[archived, translation]}
                            selectedArticleId={selected}
                            selectArticle={vi.fn()}
                            collapsed={false}
                            setCollapsed={vi.fn()}
                            createBlank={vi.fn()}
                            openStyleProfile={vi.fn()}
                            openSettings={vi.fn()}
                            language="en" />
                    </IntlProvider>
                );
                const { rerender } = render(panel(selectedArticleId));
                const archive = screen.getByRole("button", { name: "Archived (1)" });
                expect(archive.getAttribute("aria-expanded")).toBe("true");
                const motherArticlePattern = /Mother Article/;
                const spanishEditionPattern = /Spanish edition/;
                expect(screen.getByRole("button", { name: selectedArticleId === "source" ? motherArticlePattern : spanishEditionPattern }).getAttribute("aria-current")).toBe("page");
                fireEvent.click(archive);
                expect(archive.getAttribute("aria-expanded")).toBe("false");
                rerender(panel(selectedArticleId));
                expect(archive.getAttribute("aria-expanded")).toBe("false");
                fireEvent.click(archive);
                expect(archive.getAttribute("aria-expanded")).toBe("true");

                rerender(panel(undefined));
                expect(archive.getAttribute("aria-expanded")).toBe("false");
                fireEvent.click(archive);
                expect(archive.getAttribute("aria-expanded")).toBe("true");
            }
        );


        it(
            "moves between Library controls with Up and Down without taking search editing keys",
            () => {
                render(
                    <IntlProvider locale="en" messages={messages}>
                        <ArticleLibraryPanel
                            articles={[source]}
                            selectedArticleId={source.id}
                            selectArticle={vi.fn()}
                            collapsed={false}
                            setCollapsed={vi.fn()}
                            createBlank={vi.fn()}
                            openStyleProfile={vi.fn()}
                            openSettings={vi.fn()}
                            language="en" />
                    </IntlProvider>
                );

                const motherArticlePattern = /Mother Article/;
                const article = screen.getByRole("button", { name: motherArticlePattern });
                article.focus();
                fireEvent.keyDown(article, { key: "ArrowDown" });
                expect(document.activeElement).toBe(screen.getByRole("button", { name: "Settings" }));

                const search = screen.getByRole("textbox", { name: getMessage("navigation.searchArticles") });
                search.focus();
                expect(fireEvent.keyDown(search, { key: "ArrowDown" })).toBe(true);
                expect(document.activeElement).toBe(search);
            }
        );


        it.each([true, false])(
            "runs the Utility Area update action with downloadable=%s",
            async (downloadable) => {
                const updates = await configureDesktopUpdate(downloadable);
                render(
                    <IntlProvider locale="en" messages={messages}>
                        <ArticleLibraryPanel
                            articles={[]}
                            selectedArticleId={undefined}
                            selectArticle={vi.fn()}
                            collapsed={false}
                            setCollapsed={vi.fn()}
                            createBlank={vi.fn()}
                            openStyleProfile={vi.fn()}
                            openSettings={vi.fn()}
                            language="en" />
                    </IntlProvider>
                );

                const updateButton = await screen.findByRole("button", { name: "Update 0.1.1-preview.1 is available" });
                expect(updateButton.textContent).not.toContain(getMessage("settings.updates"));
                expect(updateButton.parentElement?.parentElement?.querySelector("span")?.title).toBe("EN · Local");
                expect(updateButton.parentElement?.classList.contains("size-9")).toBe(true);
                expect(updateButton.parentElement?.classList.contains("ml-auto")).toBe(true);
                expect(updateButton.classList.contains("relative")).toBe(true);
                expect(updateButton.classList.contains("hover:bg-brand-soft")).toBe(true);
                await userEvent.setup().click(updateButton);
                const action = downloadable ? updates.download : updates.openReleaseNotes;
                expect(action).toHaveBeenCalledOnce();
            }
        );


        it(
            "opens a row context menu without selecting the row and offers group actions",
            () => {
                const selectArticle = vi.fn();
                const setArchived = vi.fn().mockResolvedValue(undefined);
                render(
                    <IntlProvider locale="en" messages={messages}>
                        <ArticleLibraryPanel
                            articles={[source]}
                            selectedArticleId={undefined}
                            selectArticle={selectArticle}
                            collapsed={false}
                            setCollapsed={vi.fn()}
                            createBlank={vi.fn()}
                            openStyleProfile={vi.fn()}
                            openSettings={vi.fn()}
                            language="en"
                            setArchived={setArchived} />
                    </IntlProvider>
                );

                const motherArticlePattern = /Mother Article/;
                fireEvent.contextMenu(screen.getByRole("button", { name: motherArticlePattern }));
                expect(selectArticle).not.toHaveBeenCalled();
                expect(screen.getByRole("menuitem", { name: "Pin" })).toBeTruthy();
                fireEvent.click(screen.getByRole("menuitem", { name: "Archive" }));
                expect(setArchived).toHaveBeenCalledWith("source", true);
            }
        );


        it(
            "offers only Delete for a translation row",
            () => {
                const translation: Article = { ...source, id: "translation", title: "Spanish edition", sourceArticleId: source.id, sourceRevisionId: source.currentRevisionId };
                render(
                    <IntlProvider locale="en" messages={messages}>
                        <ArticleLibraryPanel
                            articles={[source, translation]}
                            selectedArticleId="translation"
                            selectArticle={vi.fn()}
                            collapsed={false}
                            setCollapsed={vi.fn()}
                            createBlank={vi.fn()}
                            openStyleProfile={vi.fn()}
                            openSettings={vi.fn()}
                            language="en" />
                    </IntlProvider>
                );

                const spanishEditionPattern = /Spanish edition/;
                fireEvent.contextMenu(screen.getByRole("button", { name: spanishEditionPattern }));
                expect(screen.getAllByRole("menuitem").map((item) => item.textContent)).toEqual(["Delete"]);
            }
        );
    }
);


async function configureDesktopUpdate(downloadable: boolean) {
    window.skladnoUpdates = {
        getState: vi
            .fn()
            .mockResolvedValue(
                {
                    kind: "available",
                    currentVersion: "0.1.0-preview.1",
                    version: "0.1.1-preview.1",
                    title: "Preview",
                    summary: "",
                    releaseNotesUrl: "https://example.test/release",
                    security: false,
                    automaticChecks: true,
                    includePrereleases: true,
                    networkAccess: true,
                }
            ),
        setNetworkAccess: vi.fn(),
        setAutomaticChecks: vi.fn(),
        setIncludePrereleases: vi.fn(),
        checkNow: vi.fn(),
        download: vi.fn(),
        restartAndUpdate: vi.fn(),
        openReleaseNotes: vi.fn(),
        openRecoveryGuide: vi.fn(),
        rendererReady: vi.fn(),
        subscribe: () => () => undefined,
    } satisfies DesktopUpdateClient;
    const initialState = await window.skladnoUpdates.getState();
    window.skladnoUpdates.getState = vi.fn().mockResolvedValue({ ...initialState, downloadable });

    return window.skladnoUpdates;
}
