import type { AssistantCheckpointDraftMode, AssistantCheckpointPreview, AssistantEditorialResult, RestoreAssistantCheckpointResult } from "@skladno/shared";
import { useCallback, useState } from "react";
import { useIntl } from "react-intl";
import type { EditorialWorkspaceClient } from "../../../../application/client.js";
import { useNotifications } from "../../../../notifications/NotificationProvider.js";
import { notifyTitleGeneration } from "../../articles/attention/article-title-notification.js";
import type { ArticleWorkspaceState } from "../../articles/article-workspace-state.js";
import { useAssistantEdits } from "../edits/assistant-edit-state.js";
import { useAssistantMessageHistory } from "./assistant-message-history-state.js";
import { clearAssistantRequestFeedback, useAssistantRequestActions, useAssistantRequestStore } from "../requests/assistant-request-actions.js";
import { type AssistantSelectionScope } from "../selection/assistant-selection.js";
import { useAssistantStreamEvents } from "../streaming/assistant-stream-events-state.js";

export { getAssistantSelectionScope, requestedTranslationLanguages, type AssistantSelectionScope } from "../selection/assistant-selection.js";
export type { StreamedAssistantMessage } from "../streaming/assistant-streaming.js";


export function useAssistantMessages(
    client: EditorialWorkspaceClient,
    workspace: ArticleWorkspaceState,
    selection: AssistantSelectionScope | undefined,
    onResult: (
        articleId: string,
        baseRevisionId: string,
        result: AssistantEditorialResult,
        editorialArtifactId?: string,
    ) => void,
    profileRebuilt?: { articleId: string; count: number; token: number },
) {
    const intl = useIntl();
    const { notifyError } = useNotifications();
    const store = useAssistantRequestStore();
    const article = workspace.selectedArticle;
    const { reload } = useAssistantMessageHistory({ client, articleId: article?.id, profileRebuilt, store: store.conversation });
    const { clearStream, handleAssistantEvent } = useAssistantStreamEvents({ articleId: article?.id, workspace, store, onResult });
    const { request, retry } = useAssistantRequestActions({ client, workspace, selection, intl, store, reload, clearStream, handleAssistantEvent });


    const checkpoints = useAssistantCheckpoints(client, workspace, article, store, clearStream);
    const edits = useAssistantEdits(client, workspace, article?.id, reload);
    const setClaimSelected = useCallback(
        async (claim: string, selected: boolean) => {
            if (!article)
                return;

            const requestId = store.execution.activeRequestIdByArticle[article.id];
            if (!requestId)
                return;

            try {
                await client.setAssistantClaimSelected(article.id, requestId, claim, selected);
            } catch (error) {
                notifyError(error, { fallbackMessage: intl.formatMessage({ id: "assistant.changeClaimSelectionFailed" }) });
                throw error;
            }
        },
        [article, client, intl, notifyError, store.execution.activeRequestIdByArticle]
    );


    return {
        libraryActivity: { stateByArticle: store.status.stateByArticle, messagesByArticle: store.conversation.messagesByArticle },
        ...selectedMessageState(store, article?.id),
        setClaimSelected,
        request,
        retry,
        ...checkpoints,
        ...edits,
        reload,
        cancel: () => article && store.execution.controllers.current.get(article.id)?.abort(),
    };
}


function selectedMessageState(store: ReturnType<typeof useAssistantRequestStore>, articleId: string | undefined) {
    if (!articleId)
        return {
            messages: undefined,
            state: "idle" as const,
            message: "",
            errorDetails: undefined,
            hasUnavailableAiConnection: false,
            activity: undefined,
            streamedMessage: undefined,
            factCheckClaims: undefined,
            activeRequestId: undefined,
            translatingLanguages: undefined,
        };

    return {
        translatingLanguages: store.conversation.translationLanguagesByArticle[articleId],
        messages: store.conversation.messagesByArticle[articleId],
        state: store.status.stateByArticle[articleId] ?? "idle",
        message: store.status.messageByArticle[articleId] ?? "",
        errorDetails: store.status.errorDetailsByArticle[articleId],
        hasUnavailableAiConnection: store.status.aiConnectionUnavailableByArticle[articleId] ?? false,
        activity: store.streaming.activityByArticle[articleId],
        streamedMessage: store.streaming.streamedMessagesByArticle[articleId],
        factCheckClaims: store.conversation.factCheckClaimsByArticle[articleId],
        activeRequestId: store.execution.activeRequestIdByArticle[articleId],
    };
}


export type AssistantMessagesState = ReturnType<typeof useAssistantMessages>;


function useAssistantCheckpoints(
    client: EditorialWorkspaceClient,
    workspace: ArticleWorkspaceState,
    article: ArticleWorkspaceState["selectedArticle"],
    store: ReturnType<typeof useAssistantRequestStore>,
    clearStream: (articleId: string) => void
) {
    const intl = useIntl();
    const { notify, notifyError } = useNotifications();
    const [checkpointPreview, setCheckpointPreview] = useState<AssistantCheckpointPreview>();

    const [restoredComposer, setRestoredComposer] = useState<RestoreAssistantCheckpointResult["composer"]>();

    const previewCheckpoint = useCallback(
        async (messageId: string) => {
            if (!article || store.status.stateByArticle[article.id] === "streaming")
                return;

            try {
                setCheckpointPreview(await client.previewAssistantCheckpoint(article.id, messageId));
            } catch (error) {
                notifyError(error, { fallbackMessage: intl.formatMessage({ id: "errors.assistantCheckpointInvalid" }) });
            }
        },
        [article, client, intl, notifyError, store.status.stateByArticle]
    );

    const restoreCheckpoint = useCallback(
        async (draftMode?: AssistantCheckpointDraftMode) => {
            if (!article || !checkpointPreview)
                return;

            try {
                const result = await client.restoreAssistantCheckpoint(article.id, checkpointPreview.messageId, { tailToken: checkpointPreview.tailToken, ...(draftMode ? { draftMode } : {}) });
                store.conversation.setMessagesByArticle((current) => ({ ...current, [article.id]: result.messages }));
                clearStream(article.id);
                clearAssistantRequestFeedback(store, article.id);
                store.status.setStateByArticle((current) => ({ ...current, [article.id]: "idle" }));

                workspace.applyPersistedArticle(result.article);
                notifyTitleGeneration(result.article.currentRevision.titleGeneration, intl, notify);
                setRestoredComposer(result.composer);
                setCheckpointPreview(undefined);

                return result;
            } catch (error) {
                notifyError(error, { fallbackMessage: intl.formatMessage({ id: "errors.assistantCheckpointInvalid" }) });
                throw error;
            }
        },
        [article, checkpointPreview, clearStream, client, intl, notify, notifyError, store, workspace]
    );

    return {
        checkpointPreview,
        previewCheckpoint,
        restoreCheckpoint,
        closeCheckpoint: () => setCheckpointPreview(undefined),
        restoredComposer,
    };
}
