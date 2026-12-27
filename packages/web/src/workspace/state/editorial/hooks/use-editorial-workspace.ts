import { createEditorialWorkspaceModel } from "../workspace/create-editorial-workspace-model.js";
import { useArticleWorkspaceSession } from "../workspace/hooks/use-article-workspace-session.js";
import { useWorkspaceAssistant } from "../workspace/hooks/use-workspace-assistant.js";
import { useWorkspaceActions } from "../workspace/hooks/use-workspace-actions.js";
import { useWorkspaceLifecycle } from "../workspace/hooks/use-workspace-lifecycle.js";
import { useWorkspaceShortcuts } from "../workspace/hooks/use-workspace-shortcuts.js";
import { type KeyBindingOverrides } from "@skladno/shared";
import { useCallback, useState } from "react";
import { useIntl } from "react-intl";
import { createRendererArticleFilesClient } from "../../../../application/article-files-client.js";
import type { EditorialWorkspaceClient } from "../../../../application/client.js";
import type { KeyBindingDispatcher } from "../../../../key-bindings/dispatcher.js";
import { useNotifications } from "../../../../notifications/NotificationProvider.js";
import { useArticleFiles } from "../../articles/files/article-files-state.js";


import { usePublishing } from "../../publishing/publishing-state.js";
import { useArticleAttention } from "../../articles/attention/hooks/use-article-attention.js";


interface EditorialWorkspaceNavigation {
    openStyleProfile: () => void;
    openSettings: () => void;
    openModelSettings: () => void;
}


interface EditorialWorkspaceBindings {
    dispatcher: KeyBindingDispatcher;
    keyBindingOverrides: KeyBindingOverrides;
}


export function useEditorialWorkspace(
    { client, active, navigation, bindings }: {
        client: EditorialWorkspaceClient;
        active: boolean;
        navigation: EditorialWorkspaceNavigation;
        bindings: EditorialWorkspaceBindings;
    }
) {
    const { openSettings, openStyleProfile, openModelSettings } = navigation;
    const { dispatcher, keyBindingOverrides } = bindings;
    const intl = useIntl();
    const { notifyError } = useNotifications();
    const session = useArticleWorkspaceSession(client, active, intl.locale);
    const { layout, workspace, editorial } = session;


    const assistantState = useWorkspaceAssistant(client, workspace, editorial);
    const { assistant } = assistantState;


    const attention = useArticleAttention(client, workspace.articles, assistant.libraryActivity);
    const rejectTranslation = useCallback(
        async (targetLanguage: string) => {
            await editorial.rejectTranslation(targetLanguage);
            if (workspace.selectedArticle)
                await assistant.reload(workspace.selectedArticle.id);
        },
        [assistant, editorial, workspace.selectedArticle]
    );
    const publishing = usePublishing(client, workspace.selectedArticle, workspace.content, workspace.updateArticle);
    const [fileClient] = useState(createRendererArticleFilesClient);
    const articleFiles = useArticleFiles(fileClient, client, workspace, () => layout.setView("write"));
    const actions = useWorkspaceActions({ client, intl, notifyError, workspace, layout, assistant, openSettings });
    useWorkspaceLifecycle(workspace, assistant, editorial.restoreAssistantProposal);
    const enterStyleProfile = () => {
        void workspace.flushSelected().catch(() => undefined);
        openStyleProfile();
    };
    useWorkspaceShortcuts({ dispatcher, active, actions, layout, save: workspace.save, openStyleProfile: enterStyleProfile });

    return createEditorialWorkspaceModel(
        session,
        assistantState,
        { publishing, articleFiles, attention },
        { actions, rejectTranslation, enterStyleProfile, openModelSettings },
        { dispatcher, keyBindingOverrides },
    );
}
