import { createWorkspaceBadges } from "./workspace-tab-badges.js";
export { createWorkspaceBadges } from "./workspace-tab-badges.js";
import type { GeneralSettings, KeyBindingOverrides } from "@skladno/shared";
import { KEY_BINDING_COMMAND, PUBLISH_LIMIT_PROFILE } from "@skladno/shared";
import type { IntlShape } from "react-intl";
import { useIntl } from "react-intl";
import { publishingProfileMessageId } from "../../i18n/publishing.js";
import { getShortcutHint } from "../../key-bindings/shortcut-hint.js";
import { useNotifications } from "../../notifications/NotificationProvider.js";
import { ActivityIndicator, Banner, Button, EmptyState } from "../../ui/primitives.js";
import type { AssistantSelectionSnapshot } from "../editor/selection/contracts/assistant-selection-snapshot.js";
import type { ArticleFilesState } from "../state/articles/files/article-files-state.js";
import type { ArticleRevisionsState } from "../state/articles/history/article-revisions-state.js";
import type { ArticleWorkspaceState } from "../state/articles/article-workspace-state.js";
import type { PublishingState } from "../state/publishing/publishing-state.js";
import type { WorkspaceLayoutState } from "../state/preferences/hooks/useWorkspaceLayout.js";
import type { EditorialProposalState } from "../state/proposals/editorial-proposal-state.js";
import type { TranslationsData } from "../views/translations/contracts/translations-view-data.js";
import { ArticleAlternatives } from "./alternatives/ArticleAlternatives.js";
import { ArticleHeader } from "./article-status/ArticleHeader.js";
import { ArticleStatusBar } from "./article-status/ArticleStatusBar.js";
import { WorkspaceTabBar } from "./WorkspaceTabBar.js";
import { WorkspaceViewRouter } from "./WorkspaceViewRouter.js";


interface ArticleWorkspaceViewState {
    workspace: ArticleWorkspaceState;
    layout: WorkspaceLayoutState;
    editorial: EditorialProposalState;
    revisions: ArticleRevisionsState;
    publishing: PublishingState;
    articleFiles?: ArticleFilesState;
    generalSettings: GeneralSettings;
    checkingClaimCount?: number;
    requestActive?: boolean;
    translationGeneration?: TranslationsData["generation"];
}


interface ArticleWorkspaceActions {
    createBlank: () => Promise<unknown>;
    runFactCheck: () => void;
    runTranslation: (languages: readonly string[]) => void;
    rejectTranslation?: (targetLanguage: string) => Promise<void>;
    shortcutOverrides?: KeyBindingOverrides;
    onSelectionChange?: (value: AssistantSelectionSnapshot | undefined) => void;
    assistantSelection?: string;
    updateSuggestion?: () => void;
}


export function ArticleWorkspace({ state, actions }: { state: ArticleWorkspaceViewState; actions: ArticleWorkspaceActions }) {
    const { workspace, layout, editorial } = state;
    const { createBlank, shortcutOverrides } = actions;
    const intl = useIntl();
    const article = workspace.selectedArticle;

    if (!article && workspace.state === "loading")
        return <div role="status" className="flex h-full items-center justify-center gap-2 text-muted">
            <ActivityIndicator />{intl.formatMessage({ id: "workspace.loadingArticles" })}
        </div>;

    if (!article)
        return <EmptyState title={intl.formatMessage({ id: "navigation.noArticlesYet" })} className="h-full">
            <Button
                data-focus-area="article-editor"
                data-focus-area-entry
                title={getShortcutHint(intl.formatMessage({ id: "articleWorkspace.create" }), KEY_BINDING_COMMAND.NEW_ARTICLE, shortcutOverrides)}
                onClick={() => void createBlank()}>{intl.formatMessage({ id: "articleWorkspace.create" })}
            </Button>
        </EmptyState>;

    const badges = createWorkspaceBadges(editorial, intl);

    return <div className="flex h-full min-h-0 flex-col overflow-hidden" data-article-workspace tabIndex={-1}>
        <WorkspaceArticleHeader state={state} actions={actions} />
        <WorkspaceSaveFeedback workspace={workspace} />
        <WorkspaceTabBar
            view={layout.view === "proposal" ? "write" : layout.view}
            setView={layout.setView}
            badges={badges}
            shortcutOverrides={shortcutOverrides}
            action={layout.view === "write" && editorial.review && !editorial.proposalStale && (
                <Button
                    data-focus-area="workspace-views"
                    data-focus-area-native-tab
                    className="ml-auto mr-3"
                    variant="quiet"
                    onClick={() => layout.setView("proposal")}>
                    {intl.formatMessage({ id: "views.resumeReview" })}
                </Button>
            )} />
        <WorkspaceArticleViews state={state} actions={actions} />
        <WorkspaceArticleStatus state={state} />
    </div>;
}


function WorkspaceArticleHeader({ state, actions }: { state: ArticleWorkspaceViewState; actions: ArticleWorkspaceActions }) {
    const { workspace, layout, articleFiles } = state;
    const { shortcutOverrides } = actions;
    const { notifyError } = useNotifications();
    const article = workspace.selectedArticle;
    if (!article)
        return null;

    return <ArticleHeader
        article={article}
        updateArticle={workspace.updateArticle}
        save={workspace.save}
        files={articleFiles}
        remove={workspace.remove}
        setArchived={workspace.setArchived}
        groupCount={article.sourceArticleId ? 1 : workspace.articles.filter((item) => item.id === article.id || item.sourceArticleId === article.id).length}
        focusMode={layout.focusMode}
        setFocusMode={layout.setFocusMode}
        notifyError={notifyError}
        shortcutOverrides={shortcutOverrides}
        secondaryAction={<ArticleAlternatives key={article.id} workspace={workspace} />}
    />;
}


function WorkspaceArticleStatus({ state }: { state: ArticleWorkspaceViewState }) {
    const intl = useIntl();
    const { workspace, revisions, publishing } = state;
    const { notifyError } = useNotifications();
    const article = workspace.selectedArticle;
    if (!article)
        return null;

    const revisionIndex = revisions.revisions.findIndex((revision) => revision.id === article.currentRevisionId);
    const revisionNumber = revisionIndex < 0 ? 1 : revisionIndex + 1;

    return <ArticleStatusBar
        revisionNumber={revisionNumber}
        revisionSelector={{
            revisions: revisions.revisions.length ? revisions.revisions : [article.currentRevision],
            currentRevisionId: article.currentRevisionId,
            selectForRestore: revisions.setCandidate,
        }}
        language={article.language ?? "en"}
        setLanguage={async (language) => {
            try {
                await workspace.updateArticle(article.id, { language });
            } catch (error) {
                notifyError(error, { fallbackMessage: intl.formatMessage({ id: "workspace.updateArticleFailed" }) });
            }
        }}
        saveState={workspace.saveState}
        length={publishing.length}
        profile={publishing.profile}
        customProfiles={publishing.settings.customProfiles}
        setProfile={publishing.setProfile}
        copyMarkdown={publishing.copyMarkdown}
        copyPlainText={publishing.copyPlainText}
    />;
}


function WorkspaceArticleViews({ state, actions }: { state: ArticleWorkspaceViewState; actions: ArticleWorkspaceActions }) {
    const intl = useIntl();
    const { workspace, layout, editorial, revisions, publishing, articleFiles, generalSettings, checkingClaimCount } = state;
    const { runFactCheck, runTranslation, rejectTranslation, onSelectionChange, assistantSelection } = actions;
    const article = workspace.selectedArticle;
    if (!article)
        return null;

    const publishProfileLabel = getPublishingProfileLabel(publishing, intl);

    return <WorkspaceViewRouter
        content={{
            view: layout.view,
            article,
            workspace,
            editorial,
            revisions,
            generalSettings,
            checkingClaimCount,
            requestActive: state.requestActive,
            translationGeneration: state.translationGeneration,
            publishProfile: publishing.profile,
            publishProfileLabel,
        }}
        actions={{ runFactCheck, runTranslation, rejectTranslation, onSelectionChange, assistantSelection, articleFiles }}
        navigation={{
            proposalWarningsDismissed: layout.proposalWarningsDismissed,
            dismissProposalWarnings: () => layout.setProposalWarningsDismissed(true),
            openWrite: () => layout.setView("write"),
            openAssistant: () => {
                layout.setAssistantCollapsed(false);
                layout.setView("write");
                actions.updateSuggestion?.();
            },
            selectedTranslationLanguages: layout.selectedTranslationLanguages,
            setSelectedTranslationLanguage: layout.setSelectedTranslationLanguage
        }} />;
}


function WorkspaceSaveFeedback({ workspace }: { workspace: ArticleWorkspaceState }) {
    const intl = useIntl();
    return <>
        {workspace.conflict && (
            <Banner className="m-3" tone="error" role="alert">
                <span>{intl.formatMessage({ id: "draftConflict.banner" })}</span>
                <Button className="ml-auto" variant="contextual" onClick={workspace.openComparison}>
                    {intl.formatMessage({ id: "draftConflict.compare" })}
                </Button>
            </Banner>
        )}
        {workspace.saveState === "error" && (
            <Banner className="m-3" tone="warning" role="alert">
                <span>{intl.formatMessage({ id: "draftSave.failure" })}</span>
                <Button className="ml-auto" variant="contextual" onClick={() => void workspace.retry()}>{intl.formatMessage({ id: "draftSave.retry" })}</Button>
            </Banner>
        )}
    </>;
}


function getPublishingProfileLabel(publishing: PublishingState, intl: IntlShape) {
    return publishing.settings.customProfiles.find((profile) => profile.id === publishing.profile.id)?.name ??
        (publishing.profile.id === PUBLISH_LIMIT_PROFILE.NO_RESTRICTIONS
            ? intl.formatMessage({ id: "publishing.noRestrictions" })
            : intl.formatMessage({ id: publishingProfileMessageId(publishing.profile.id) }));

}
