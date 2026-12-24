import { useEffect, useRef, type ReactNode } from "react";
import type { Article, ArticleRevisionSummary, GeneralSettings, PublishLimitProfile } from "@skladno/shared";
import type { ArticleRevisionsState } from "../state/article-revisions-state.js";
import type { ArticleWorkspaceState } from "../state/article-workspace-state.js";
import type { EditorialProposalState } from "../state/editorial-proposal-state.js";
import { ArticleEditorView } from "../views/ArticleEditorView.js";
import { FactCheckView } from "../views/FactCheckView.js";
import { ProposalReviewView } from "../views/ProposalReviewView.js";
import type { WorkspaceView } from "../workspace-views.js";
import { RevisionHistoryView } from "../views/RevisionHistoryView.js";
import { TranslationsView } from "../views/TranslationsView.js";
import type { AssistantSelectionSnapshot } from "../editor/ArticleEditorPlugins.js";
import type { ArticleFilesState } from "../state/article-files-state.js";
import type { TranslationsData } from "../views/translations-view-data.js";


interface WorkspaceViewContent {
    view: WorkspaceView;
    article: Article;
    workspace: ArticleWorkspaceState;
    editorial: EditorialProposalState;
    revisions: ArticleRevisionsState;
    generalSettings: GeneralSettings;
    checkingClaimCount?: number;
    requestActive?: boolean;
    translationGeneration?: TranslationsData["generation"];
    publishProfile: PublishLimitProfile;
    publishProfileLabel: string;
}


interface WorkspaceViewActions {
    articleFiles?: ArticleFilesState;
    runFactCheck: () => void;
    runTranslation: (languages: readonly string[]) => void;
    rejectTranslation?: (targetLanguage: string) => Promise<void>;
    onSelectionChange?: (value: AssistantSelectionSnapshot | undefined) => void;
    assistantSelection?: string;
}


interface WorkspaceViewNavigation {
    proposalWarningsDismissed: boolean;
    dismissProposalWarnings: () => void;
    openWrite: () => void;
    openAssistant: () => void;
    selectedTranslationLanguages: Readonly<Record<string, string>>;
    setSelectedTranslationLanguage: (articleId: string, targetLanguage: string) => void;
}


export function WorkspaceViewRouter({ content, actions, navigation }: { content: WorkspaceViewContent; actions: WorkspaceViewActions; navigation: WorkspaceViewNavigation }) {
    const { view, article, workspace, editorial, revisions, generalSettings, checkingClaimCount, publishProfile, publishProfileLabel } = content;
    const { runFactCheck, runTranslation, rejectTranslation, onSelectionChange, assistantSelection } = actions;
    const { proposalWarningsDismissed, dismissProposalWarnings, openWrite, openAssistant, selectedTranslationLanguages, setSelectedTranslationLanguage } = navigation;
    const reviewing = view === "proposal" && Boolean(editorial.review);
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
    const panelView = view === "proposal" ? "write" : view;
    const renderPanel = (children: ReactNode) => (
        <section
            data-focus-area={panelView === "write" && !reviewing ? undefined : "article-editor"}
            role="tabpanel"
            id={`workspace-panel-${panelView}`}
            aria-labelledby={`workspace-tab-${panelView}`}
            className={panelClassName(view)}>{children}
        </section>
    );
    const articleRevisions = revisions.revisions.length ? revisions.revisions : [article.currentRevision];
    const translationRevisions: ArticleRevisionSummary[] = articleRevisions.map(
        (revision) => {
            if (!("content" in revision))
                return revision;

            const { content, ...summary } = revision;
            return { ...summary, characterCount: Array.from(content).length };
        }
    );

    switch (view) {
        case "write":
        case "proposal":
            return renderPanel(
                <>
                    <div ref={editorSurface} hidden={reviewing} className={reviewing ? "hidden" : "min-h-0 flex-1 flex flex-col"}>
                        <ArticleEditorView
                            articleId={article.id}
                            notes={{ items: article.editorNotes ?? [], change: (editorNoteChange) => workspace.updateArticle(article.id, { editorNoteChange }) }}
                            content={workspace.content}
                            setContent={workspace.setContent}
                            onSelectionChange={onSelectionChange}
                            assistantSelection={assistantSelection}
                            language={article.language} />
                    </div>
                    {reviewing && (
                        <ProposalReviewView
                            data={{
                                review: editorial.proposalStale ? editorial.edits.effectiveReview : editorial.review,
                                accepted: editorial.accepted,
                                stale: editorial.proposalStale,
                                decisions: editorial.decisions,
                                summaries: editorial.summary.values,
                                summaryState: editorial.summary.state,
                                warningsDismissed: proposalWarningsDismissed,
                                typography: editorial.base?.typography,
                                edits: editorial.edits,
                                generating: editorial.state === "streaming",
                                showProposalDiffStripes: generalSettings.showProposalDiffStripes,
                            }}
                            actions={{
                                setDecision: editorial.setDecision,
                                setReplacement: editorial.edits.setReplacement,
                                markAllAccepted: editorial.markAllAccepted,
                                resetAllDecisions: editorial.resetAllDecisions,
                                applyDecisions: editorial.applyDecisions,
                                rejectAll: editorial.rejectAll,
                                dismissProposal: editorial.dismissProposal,
                                dismissWarnings: dismissProposalWarnings,
                                openWrite,
                                openAssistant,
                            }}
                        />
                    )}
                </>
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

        case "fact-check": {
            const revisionNumber = revisions.revisions.findIndex((revision) => revision.id === editorial.factCheck?.reviewedRevisionId);
            const reusedRevisionNumbers = Object.fromEntries(revisions.revisions.map((revision, index) => [revision.id, index + 1]));
            return renderPanel(<FactCheckView data={{ factCheck: editorial.factCheck, currentRevisionId: article.currentRevisionId, revisions: articleRevisions, runs: editorial.factCheckRuns, selectedRun: editorial.selectedFactCheckRun, revisionNumber: revisionNumber < 0 ? undefined : revisionNumber + 1, reusedRevisionNumbers, stale: editorial.factCheckStale, historical: editorial.factCheckHistorical, generalSettings, checkingClaimCount }} actions={{ runAgain: runFactCheck, selectRun: editorial.selectFactCheckRun, resolve: editorial.resolveFactCheck, proposeCorrections: editorial.proposeFactCorrections }} />);
        }

        case "translations":
            return renderPanel(<TranslationsView key={article.id} data={{ article, sourceContent: workspace.content, requestActive: content.requestActive, generation: content.translationGeneration, generalSettings, revisionNumbers: Object.fromEntries(articleRevisions.map((revision, index) => [revision.id, index + 1])), revisions: translationRevisions, sourceArticle: workspace.sourceArticle, linkedTranslations: workspace.articles.filter((item) => item.sourceArticleId === article.id), translations: editorial.translations, stale: Boolean(article.sourceArticleId && workspace.articles.find((item) => item.id === article.sourceArticleId)?.currentRevisionId !== article.sourceRevisionId), translationLanguages: generalSettings.defaultTranslationLanguages.filter((language) => language !== article.language), publishProfile, publishProfileLabel, selectedTargetLanguage: selectedTranslationLanguages[article.id] }} actions={{ create: editorial.createTranslation, reject: rejectTranslation ?? editorial.rejectTranslation, edit: openWrite, openArticle: workspace.selectArticle, selectTargetLanguage: (targetLanguage) => setSelectedTranslationLanguage(article.id, targetLanguage), translate: runTranslation }} />);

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
            return ("min-h-0 flex-1 overflow-y-auto p-4 [scrollbar-color:var(--color-border-strong)_transparent] [scrollbar-width:thin] " +
                "[&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-button]:hidden [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-border-strong");
    }
}
