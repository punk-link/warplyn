import { ASSISTANT_EVENT, type AssistantEditorialResult, type AssistantEvent } from "@skladno/shared";
import { useCallback, useEffect } from "react";
import { useIntl } from "react-intl";
import { useNotifications } from "../../../../notifications/NotificationProvider.js";
import { notifyTitleGeneration } from "../../articles/attention/article-title-notification.js";
import type { ArticleWorkspaceState } from "../../articles/article-workspace-state.js";
import { appendAssistantActivity } from "./append-assistant-activity.js";
import type { AssistantRequestStore } from "../requests/assistant-request-actions.js";
import { updateStreamedMessage } from "./assistant-streaming.js";


interface AssistantStreamEventsOptions {
    articleId: string | undefined;
    workspace: ArticleWorkspaceState;
    store: AssistantRequestStore;
    onResult: (articleId: string, baseRevisionId: string, result: AssistantEditorialResult, editorialArtifactId?: string) => void;
}


export function useAssistantStreamEvents({ articleId, workspace, store, onResult }: AssistantStreamEventsOptions) {
    const intl = useIntl();
    const { notify } = useNotifications();
    const { streamBuffers, setActivityByArticle, setStreamedMessagesByArticle } = store.streaming;
    const { setFactCheckClaimsByArticle } = store.conversation;
    const { setActiveRequestIdByArticle } = store.execution;
    const clearStream = useCallback(
        (id: string) => {
            delete streamBuffers.current[id];
            setStreamedMessagesByArticle(
                (current) => {
                    const next = { ...current };
                    delete next[id];

                    return next;
                }
            );
        },
        [setStreamedMessagesByArticle, streamBuffers]
    );

    useEffect(
        () => {
            streamBuffers.current = {};
            setStreamedMessagesByArticle({});
        },
        [articleId, setStreamedMessagesByArticle, streamBuffers]
    );

    const handleCompletedEvent = useCallback(
        (event: Extract<AssistantEvent, { type: typeof ASSISTANT_EVENT.COMPLETED }>, id: string, revisionId: string) => {
            if (["proposal_prepared", "translation_proposal_prepared", "proposal_and_findings_prepared"].includes(event.responseKind)) {
                const ready = { id: "proposalReady", status: "completed" } as const;
                setActivityByArticle((current) => ({ ...current, [id]: appendAssistantActivity(current[id], ready) }));
            }

            if (!event.result)
                return;

            const result = event.result;
            applyCompletedResult({ workspace, onResult }, id, revisionId, result, event.editorialArtifactId);
            notifyTitleGeneration(result.titleGeneration, intl, notify);

            if (result.factCheck) {
                const { factCheck } = result;
                setFactCheckClaimsByArticle(
                    (claims) => ({
                        ...claims,
                        [id]: factCheck.findings.map(({ claim }) => ({ claim, checked: true })),
                    })
                );
            }
        },
        [intl, notify, onResult, setActivityByArticle, setFactCheckClaimsByArticle, workspace]
    );

    const handleAssistantEvent = useCallback(
        (event: AssistantEvent, id: string, revisionId: string, streamedId: string) => {
            switch (event.type) {
                case ASSISTANT_EVENT.ACCEPTED:
                    setActiveRequestIdByArticle((current) => ({ ...current, [id]: event.requestId }));
                    break;
                case ASSISTANT_EVENT.CAPABILITY_ACTIVITY:
                    setActivityByArticle((current) => ({ ...current, [id]: appendAssistantActivity(current[id], event.activity) }));
                    break;
                case ASSISTANT_EVENT.TOOL_STATUS: {
                    if (!event.claims)
                        break;

                    const { claims } = event;
                    setFactCheckClaimsByArticle((current) => ({ ...current, [id]: claims }));
                    break;
                }
                case ASSISTANT_EVENT.COMPLETED:
                    handleCompletedEvent(event, id, revisionId);
                    break;
            }

            updateStreamedMessage(
                {
                    event,
                    articleId: id,
                    streamedId,
                    buffers: streamBuffers.current,
                    update: (next) => setStreamedMessagesByArticle(
                        (current) => ({
                            ...current,
                            [id]: { ...current[id], ...next, createdAt: current[id]?.createdAt ?? next.createdAt },
                        })
                    ),
                }
            );
        },
        [handleCompletedEvent, setActivityByArticle, setFactCheckClaimsByArticle, setActiveRequestIdByArticle,
            setStreamedMessagesByArticle, streamBuffers]
    );


    return { clearStream, handleAssistantEvent };
}


function applyCompletedResult(
    { workspace, onResult }: Pick<AssistantStreamEventsOptions, "workspace" | "onResult">,
    id: string,
    revisionId: string,
    result: AssistantEditorialResult,
    artifactId: string | undefined,
): void {
    onResult(id, revisionId, result, artifactId);
    if (result.metadataChanged || result.articleChanged)
        void workspace.refreshArticle(id, Boolean(result.articleChanged)).catch(() => undefined);
}
