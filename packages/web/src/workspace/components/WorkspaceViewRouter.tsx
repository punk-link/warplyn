import { WorkspaceWritingPanel } from "./WorkspaceWritingPanel.js";
import type { WorkspaceViewNavigation } from "./contracts/workspace-view-navigation.js";
import type { WorkspaceViewActions } from "./contracts/workspace-view-actions.js";
import type { WorkspaceViewContent } from "./contracts/workspace-view-content.js";
import type { ArticleRevisionSummary } from "@skladno/shared";
import { useEffect, useRef, type ReactNode } from "react";


import { FactCheckView } from "../views/fact-check/components/FactCheckView.js";
import { RevisionHistoryView } from "../views/history/components/RevisionHistoryView.js";


import { TranslationsView } from "../views/translations/components/TranslationsView.js";
import type { WorkspaceView } from "../workspace-views.js";


export function WorkspaceViewRouter(
    {
        content,
        actions,
        navigation,
    }: {
        content: WorkspaceViewContent;
        actions: WorkspaceViewActions;
        navigation: WorkspaceViewNavigation;
    }
) {
    const { view, article, editorial, revisions, generalSettings } = content;


    const reviewing = view === "proposal" && Boolean(editorial.review);
    const editorSurface = useWorkspaceViewNavigation(content, navigation.openWrite);
    const renderPanel = (children: ReactNode) => <WorkspaceViewPanel view={view} reviewing={reviewing}>{children}</WorkspaceViewPanel>;
    const articleRevisions = revisions.revisions.length ? revisions.revisions : [article.currentRevision];

    switch (view) {
        case "write":
        case "proposal":
            return renderPanel(
                <WorkspaceWritingPanel
                    content={content}
                    actions={actions}
                    navigation={navigation}
                    editorSurface={editorSurface}
                    reviewing={reviewing} />
            );

        case "revisions":
            return renderPanel(
                <RevisionHistoryView
                    loadRevision={revisions.loadRevision}
                    revisions={revisions.revisions}
                    currentRevisionId={article.currentRevisionId}
                    select={revisions.setCandidate}
                    generalSettings={generalSettings}
                    files={actions.articleFiles} />
            );

        case "fact-check":
            return renderPanel(renderFactCheckPanel(content, actions, articleRevisions));

        case "translations":
            return renderPanel(
                renderTranslationsPanel(content, actions, navigation, articleRevisions),
            );

        default:
            return null;
    }
}


function panelClassName(view: WorkspaceView): string {
    switch (view) {
        case "write":
        case "revisions":
        case "proposal":
            return "flex min-h-0 flex-1 flex-col overflow-hidden";
        case "translations":
            return "flex min-h-0 flex-1 flex-col overflow-hidden p-4";
        default:
            return (
                "min-h-0 flex-1 overflow-y-auto p-4 [scrollbar-color:var(--color-border-strong)_transparent] [scrollbar-width:thin] " +
                "[&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-button]:hidden " +
                "[&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-border-strong"
            );
    }
}


function useWorkspaceViewNavigation({ editorial, view }: WorkspaceViewContent, openWrite: () => void) {
    const staleSnapshot = useRef(editorial.proposalStale ? editorial.review : undefined);
    useEffect(
        () => {
            if (!editorial.proposalStale) {
                staleSnapshot.current = undefined;
                return;
            }

            if (staleSnapshot.current === editorial.review)
                return;

            staleSnapshot.current = editorial.review;
            if (view === "proposal")
                openWrite();
        },
        [editorial.review, editorial.proposalStale, view, openWrite]
    );
    const editorSurface = useRef<HTMLDivElement>(null);
    const previousView = useRef(view);
    useEffect(
        () => {
            if (previousView.current === "proposal" && view === "write")
                editorSurface.current?.querySelector<HTMLElement>("[contenteditable=true]")?.focus({ preventScroll: true });

            previousView.current = view;
        },
        [view]
    );

    return editorSurface;
}


function summarizeTranslationRevisions(articleRevisions: WorkspaceViewContent["revisions"]["revisions"]) {
    const translationRevisions: ArticleRevisionSummary[] = articleRevisions.map(
        (revision) => {
            if (!("content" in revision))
                return revision;

            const { content, ...summary } = revision;
            return { ...summary, characterCount: Array.from(content).length };
        }
    );

    return translationRevisions;
}


function renderFactCheckPanel(content: WorkspaceViewContent, actions: WorkspaceViewActions, articleRevisions: WorkspaceViewContent["revisions"]["revisions"]) {
    const { revisions, article, editorial, generalSettings, checkingClaimCount } = content;
    const { runFactCheck } = actions;
    const revisionNumber = revisions.revisions.findIndex((revision) => revision.id === editorial.factCheck?.reviewedRevisionId);
    const reusedRevisionNumbers = Object.fromEntries(revisions.revisions.map((revision, index) => [revision.id, index + 1]));

    return (
        <FactCheckView
            data={{
                factCheck: editorial.factCheck,
                currentRevisionId: article.currentRevisionId,
                revisions: articleRevisions,
                runs: editorial.factCheckRuns,
                selectedRun: editorial.selectedFactCheckRun,
                revisionNumber: revisionNumber < 0 ? undefined : revisionNumber + 1,
                reusedRevisionNumbers,
                stale: editorial.factCheckStale,
                historical: editorial.factCheckHistorical,
                generalSettings,
                checkingClaimCount,
            }}
            actions={{
                runAgain: runFactCheck,
                selectRun: editorial.selectFactCheckRun,
                resolve: editorial.resolveFactCheck,
                proposeCorrections: editorial.proposeFactCorrections,
            }}
        />
    );

}


function WorkspaceViewPanel({ view, reviewing, children }: { view: WorkspaceView; reviewing: boolean; children: ReactNode }) {
    const panelView = view === "proposal" ? "write" : view;
    return (
        <section
            data-focus-area={panelView === "write" && !reviewing ? undefined : "article-editor"}
            role="tabpanel"
            id={`workspace-panel-${panelView}`}
            aria-labelledby={`workspace-tab-${panelView}`}
            className={panelClassName(view)}>{children}
        </section>
    );
}


function translationPanelData(
    content: WorkspaceViewContent,
    navigation: WorkspaceViewNavigation,
    articleRevisions: WorkspaceViewContent["revisions"]["revisions"],
): Parameters<typeof TranslationsView>[0]["data"] {
    const { article, workspace, editorial, generalSettings, publishProfile, publishProfileLabel } = content;
    const { selectedTranslationLanguages } = navigation;
    const translationRevisions = summarizeTranslationRevisions(articleRevisions);

    return {
        article,
        sourceContent: workspace.content,
        requestActive: content.requestActive,
        generation: content.translationGeneration,
        generalSettings,
        revisionNumbers: Object.fromEntries(articleRevisions.map((revision, index) => [revision.id, index + 1])),
        revisions: translationRevisions,
        sourceArticle: workspace.sourceArticle,
        linkedTranslations: workspace.articles.filter((item) => item.sourceArticleId === article.id),
        translations: editorial.translations,
        stale: Boolean(
            article.sourceArticleId &&
                            workspace.articles.find((item) => item.id === article.sourceArticleId)?.currentRevisionId !==
                                article.sourceRevisionId,
        ),
        translationLanguages: generalSettings.defaultTranslationLanguages.filter(
            (language) => language !== article.language,
        ),
        publishProfile,
        publishProfileLabel,
        selectedTargetLanguage: selectedTranslationLanguages[article.id],
    };
}


function renderTranslationsPanel(
    content: WorkspaceViewContent,
    actions: WorkspaceViewActions,
    navigation: WorkspaceViewNavigation,
    articleRevisions: WorkspaceViewContent["revisions"]["revisions"],
) {
    const { article, workspace, editorial } = content;
    const { rejectTranslation, runTranslation } = actions;
    const { openWrite, setSelectedTranslationLanguage } = navigation;

    return <TranslationsView key={article.id} data={translationPanelData(content, navigation, articleRevisions)} actions={{
        create: editorial.createTranslation,
        reject: rejectTranslation ?? editorial.rejectTranslation,
        edit: openWrite,
        openArticle: workspace.selectArticle,
        selectTargetLanguage: (targetLanguage) => setSelectedTranslationLanguage(article.id, targetLanguage),
        translate: runTranslation,
    }} />;
}
