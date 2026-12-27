import { useCallback, useEffect, useRef, useState } from "react";
import type { AssistantSelectionSnapshot } from "../../../../editor/selection/contracts/assistant-selection-snapshot.js";
import { type ArticleWorkspaceState } from "../../../articles/article-workspace-state.js";
import { getAssistantSelectionScope, type AssistantSelectionScope } from "../../history/assistant-messages-state.js";


export function useAssistantSelection(workspace: ArticleWorkspaceState) {
    const [assistantSelection, setAssistantSelection] = useState<AssistantSelectionScope>();
    const assistantSelectionVersion = useRef(0);

    useEffect(
        () => {
            assistantSelectionVersion.current += 1;
            setAssistantSelection(undefined);
        },
        [workspace.content, workspace.selectedArticleId]
    );

    const onSelectionChange = useCallback(
        (snapshot: AssistantSelectionSnapshot | undefined) => {
            const version = ++assistantSelectionVersion.current;
            if (!snapshot || !workspace.selectedArticle) {
                setAssistantSelection(undefined);
                return;
            }

            void getAssistantSelectionScope(workspace.selectedArticle.id, snapshot).then(
                (selection) => {
                    if (version === assistantSelectionVersion.current)
                        setAssistantSelection(selection);
                }
            );
        },
        [workspace]
    );

    const clearAssistantSelection = useCallback(
        () => {
            assistantSelectionVersion.current += 1;
            setAssistantSelection(undefined);
        },
        []
    );

    return { assistantSelection, onSelectionChange, clearAssistantSelection };
}
