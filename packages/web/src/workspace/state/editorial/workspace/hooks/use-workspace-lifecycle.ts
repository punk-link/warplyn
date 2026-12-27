import { ELECTRON_LIFECYCLE_EVENT } from "@skladno/shared";
import { useEffect, useRef } from "react";
import type { ArticleWorkspaceState } from "../../../articles/article-workspace-state.js";
import type { AssistantMessagesState } from "../../../assistant/history/assistant-messages-state.js";
import type { EditorialProposalState } from "../../../proposals/editorial-proposal-state.js";


export function useWorkspaceLifecycle(
    workspace: Pick<ArticleWorkspaceState, "flushSelected">,
    assistant: Pick<AssistantMessagesState, "messages">,
    restoreAssistantProposal: EditorialProposalState["restoreAssistantProposal"],
) {
    useEffect(
        () => {
            restoreAssistantProposal(assistant.messages);
        },
        [assistant.messages, restoreAssistantProposal]
    );

    const flushSelectedRef = useRef(workspace.flushSelected);
    flushSelectedRef.current = workspace.flushSelected;

    useEffect(
        () => {
            const prepareClose = (event: Event) => {
                if (!(event instanceof CustomEvent) || typeof event.detail !== "string")
                    return;

                const requestId = event.detail;
                void flushSelectedRef.current().then(
                    () =>
                        window.dispatchEvent(
                            new CustomEvent(
                                ELECTRON_LIFECYCLE_EVENT.checkpointResult,
                                {
                                    detail: JSON.stringify({ requestId, ok: true }),
                                }
                            ),
                        ),
                    () =>
                        window.dispatchEvent(
                            new CustomEvent(
                                ELECTRON_LIFECYCLE_EVENT.checkpointResult,
                                {
                                    detail: JSON.stringify({ requestId, ok: false }),
                                }
                            ),
                        ),
                );
            };

            window.addEventListener(ELECTRON_LIFECYCLE_EVENT.prepareClose, prepareClose);
            return () => window.removeEventListener(ELECTRON_LIFECYCLE_EVENT.prepareClose, prepareClose);
        },
        []
    );
}
