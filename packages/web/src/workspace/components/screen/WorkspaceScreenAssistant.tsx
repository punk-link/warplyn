
import { getRelevantEditorNotes } from "@skladno/shared";


import { getDesktopSettingsClient } from "../../../application/desktop-client.js";


import { EditorialAssistantPanel } from "../EditorialAssistantPanel.js";


import type { WorkspaceScreenContent } from "./contracts/workspace-screen-content.js";
import type { WorkspaceScreenActions } from "./contracts/workspace-screen-actions.js";
import type { WorkspaceScreenEnvironment } from "./contracts/workspace-screen-environment.js";
import type { WorkspaceScreenSelection } from "./contracts/workspace-screen-selection.js";


export function WorkspaceScreenAssistant(
    {
        content,
        actions,
        environment,
        selection,
        layout,
    }: {
        content: WorkspaceScreenContent;
        actions: WorkspaceScreenActions;
        environment: WorkspaceScreenEnvironment;
        selection: WorkspaceScreenSelection;
        layout?: Parameters<typeof EditorialAssistantPanel>[0]["layout"];
    }
) {
    const { workspace } = content;


    const { assistantSelection } = selection;


    return <EditorialAssistantPanel
        key={workspace.selectedArticle?.id}
        editorNotes={getRelevantEditorNotes(
            workspace.selectedArticle?.editorNotes ?? [],
            workspace.content,
            assistantSelection ? { kind: "selection", ...assistantSelection } : { kind: "article" }
        )}
        data={assistantPanelData(content, environment, selection)}
        actions={assistantPanelActions(content, actions, environment, selection)}
        layout={layout ?? { collapsed: content.layout.assistantCollapsed, setCollapsed: content.layout.setAssistantCollapsed }} />;
}


function assistantPanelActions(
    content: WorkspaceScreenContent,
    actions: WorkspaceScreenActions,
    environment: WorkspaceScreenEnvironment,
    selection: WorkspaceScreenSelection,
): Parameters<typeof EditorialAssistantPanel>[0]["actions"] {
    const { layout, assistant } = content;
    const { openStyleProfile, openModelSettings } = actions;
    const { loadAuthorSkills, dispatcher, shortcutOverrides } = environment;

    const { clearAssistantSelection } = selection;


    const desktop = getDesktopSettingsClient();

    return {
        onRequest: assistant.request,
        onCancel: assistant.cancel,
        onRetry: assistant.retry,
        setClaimSelected: assistant.setClaimSelected,
        setEditMode: assistant.setEditMode,
        applyEdit: assistant.applyEdit,
        loadAuthorSkills,
        dispatcher,
        shortcutOverrides,
        openView: (view) => {
            if (view === "style-profile")
                openStyleProfile();
            else
                layout.setView(view);
        },
        openSkillFolder: desktop?.revealCreatedSkillDirectory
            ? (requestId) => void desktop.revealCreatedSkillDirectory?.(requestId) : undefined,
        openSettings: openModelSettings,
        clearSelection: clearAssistantSelection,
        previewCheckpoint: assistant.previewCheckpoint,
        restoreCheckpoint: assistant.restoreCheckpoint,
        closeCheckpoint: assistant.closeCheckpoint
    };
}


function assistantPanelData(
    content: WorkspaceScreenContent,
    environment: WorkspaceScreenEnvironment,
    selection: WorkspaceScreenSelection,
): Parameters<typeof EditorialAssistantPanel>[0]["data"] {
    const { workspace, assistant, editorial, generalSettings, authorSkills } = content;
    const { hasUsableAiConnection } = environment;


    const { assistantSelection } = selection;


    return {
        articleId: workspace.selectedArticle?.id,
        currentRevisionId: workspace.selectedArticle?.currentRevisionId,
        hasProposal: Boolean(editorial.base),
        state: assistant.state,
        message: assistant.message,
        errorDetails: assistant.errorDetails,
        hasUnavailableAiConnection: assistant.hasUnavailableAiConnection,
        hasUsableAiConnection,
        streamedMessage: assistant.streamedMessage,
        activity: assistant.activity,
        factCheckClaims: assistant.factCheckClaims ?? editorial.factCheck?.findings.map(({ claim }) => ({ claim, checked: true })),
        activeRequestId: assistant.activeRequestId,
        translationLanguages: generalSettings.defaultTranslationLanguages
            .filter((language) => language !== workspace.selectedArticle?.language),
        assistantMessages: assistant.messages,
        selection: assistantSelection,
        generalSettings,
        editMode: assistant.editMode,
        checkpointPreview: assistant.checkpointPreview,
        restoredComposer: assistant.restoredComposer,
        authorSkills,
    };
}
