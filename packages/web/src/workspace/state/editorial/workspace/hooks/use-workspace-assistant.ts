import { useCallback, useState } from "react";
import type { EditorialWorkspaceClient } from "../../../../../application/client.js";
import type { ArticleWorkspaceState } from "../../../articles/article-workspace-state.js";
import type { EditorialProposalState } from "../../../proposals/editorial-proposal-state.js";
import { useStyleCorpus } from "../../style-corpus-state.js";
import { useAssistantMessages } from "../../../assistant/history/assistant-messages-state.js";
import { useAssistantSelection } from "../../../assistant/selection/hooks/use-assistant-selection.js";
import { useAuthorSkills } from "../../../skills/hooks/use-author-skills.js";


export function useWorkspaceAssistant(
    client: EditorialWorkspaceClient,
    workspace: ArticleWorkspaceState,
    editorial: Pick<EditorialProposalState, "applyAssistantResult">,
) {
    const [profileRebuilt, setProfileRebuilt] = useState<{ articleId: string; count: number; token: number }>();

    const corpus = useStyleCorpus(
        client,
        (count) => {
            if (workspace.selectedArticle)
                setProfileRebuilt({ articleId: workspace.selectedArticle.id, count, token: Date.now() });
        }
    );

    const selection = useAssistantSelection(workspace);

    const [alternativesByArticle, setAlternativesByArticle] = useState<Record<string, import("@skladno/shared").ArticleAlternativeReview[]>>({});

    const authorSkills = useAuthorSkills(client);

    const applyAssistantResult = useCallback(
        (
            articleId: string,
            baseRevisionId: string,
            result: import("@skladno/shared").AssistantEditorialResult,
            editorialArtifactId?: string,
        ) => {
            editorial.applyAssistantResult(articleId, baseRevisionId, result, editorialArtifactId);
            const alternatives = result.alternatives;
            if (alternatives)
                setAlternativesByArticle(
                    (current) => ({
                        ...current,
                        [articleId]: [
                            ...(current[articleId] ?? []).filter((review) => review.requestId !== alternatives.requestId), alternatives,
                        ]
                    })
                );
        },
        [editorial]
    );

    const assistant = useAssistantMessages(client, workspace, selection.assistantSelection, applyAssistantResult, profileRebuilt);

    const capturedAlternatives = alternativesByArticle[workspace.selectedArticleId ?? ""] ?? [];

    const visibleAlternatives = capturedAlternatives.filter(
        (review) => assistant.messages?.some(
            (message) =>
                message.requestId === review.requestId && message.status === "completed"
        )
    );

    return { assistant, selection, authorSkills, corpus, alternatives: visibleAlternatives };
}

