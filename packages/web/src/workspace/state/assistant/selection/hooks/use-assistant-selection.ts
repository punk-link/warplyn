import { useCallback, useLayoutEffect, useRef, useState } from "react";
import type { AssistantSelectionSnapshot } from "../../../../editor/selection/contracts/assistant-selection-snapshot.js";
import { type ArticleWorkspaceState } from "../../../articles/article-workspace-state.js";
import { getAssistantSelectionScope, type AssistantSelectionScope } from "../../history/assistant-messages-state.js";


export function useAssistantSelection({ selectedArticleId, content }: Pick<ArticleWorkspaceState, "selectedArticleId" | "content">) {
    const [assistantSelection, setSelection] = useState<AssistantSelectionScope>();
    const version = useRef(0);

    const clearAssistantSelection = useCallback(
        () => {
            version.current += 1;
            setSelection(undefined);
        },
        []
    );

    useLayoutEffect(clearAssistantSelection, [clearAssistantSelection, content, selectedArticleId]);

    const onSelectionChange = useCallback(
        (snapshot: AssistantSelectionSnapshot | undefined) => {
            if (!snapshot || !selectedArticleId)
                return;

            if (snapshot.markdown !== content) {
                clearAssistantSelection();
                return;
            }

            const capture = ++version.current;
            setSelection(pendingSelection(selectedArticleId, snapshot));
            const finish = (scope?: AssistantSelectionScope) => {
                if (capture === version.current)
                    setSelection(scope?.invalidated ? undefined : scope);
            };
            void getAssistantSelectionScope(selectedArticleId, snapshot).then(finish, () => finish());
        },
        [selectedArticleId, content, clearAssistantSelection]
    );

    return { assistantSelection, onSelectionChange, clearAssistantSelection };
}


function pendingSelection(articleId: string, snapshot: AssistantSelectionSnapshot): AssistantSelectionScope {
    const { preview, startOffset, endOffset } = snapshot;
    return { articleId, fingerprint: "", preview, startOffset, endOffset, invalidated: false };
}
