import { BUILT_IN_SKILL } from "@skladno/shared";
import { useCallback } from "react";
import type { IntlShape } from "react-intl";
import type { EditorialWorkspaceClient } from "../../../../../application/client.js";
import type { Notifications } from "../../../../../notifications/contracts/notifications.js";
import { createArticleWithDefaults } from "../../../articles/mutations/article-creation.js";
import type { ArticleWorkspaceState } from "../../../articles/article-workspace-state.js";
import type { AssistantMessagesState } from "../../../assistant/history/assistant-messages-state.js";
import type { WorkspaceLayoutState } from "../../../preferences/hooks/useWorkspaceLayout.js";


export function useWorkspaceActions(
    { client, intl, notifyError, workspace, layout, assistant, openSettings }: {
        client: EditorialWorkspaceClient;
        intl: IntlShape;
        notifyError: Notifications["notifyError"];
        workspace: ArticleWorkspaceState;
        layout: WorkspaceLayoutState;
        assistant: AssistantMessagesState;
        openSettings: () => void;
    }
) {
    const createBlank = useCallback(
        async () => {
            try {
                return await createArticleWithDefaults(
                    client,
                    workspace.create,
                    {
                        title: "",
                        content: "",
                    }
                );
            } catch (error) {
                notifyError(error, { fallbackMessage: intl.formatMessage({ id: "workspace.createArticleFailed" }) });
            }
        },
        [client, intl, notifyError, workspace]
    );

    const enterSettings = useCallback(
        () => {
            void workspace.flushSelected().catch(() => undefined);
            openSettings();
        },
        [openSettings, workspace]
    );

    const runFactCheck = useCallback(
        () => {
            layout.setAssistantCollapsed(false);
            void assistant.request("", BUILT_IN_SKILL.FACT_CHECKING);
        },
        [assistant, layout]
    );

    const runTranslation = useCallback(
        (languages: readonly string[]) => {
            if (!languages.length)
                return;

            void assistant.request("", BUILT_IN_SKILL.TRANSLATION, languages, undefined, true);
        },
        [assistant]
    );

    return { createBlank, enterSettings, runFactCheck, runTranslation };
}


export type WorkspaceActions = ReturnType<typeof useWorkspaceActions>;

