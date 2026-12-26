import type { ArticleAlternativeReview } from "@skladno/shared";
import type { ReactNode } from "react";
import type { ArticleWorkspaceState } from "../../state/articles/article-workspace-state.js";
import { AssistantAlternativesContext } from "../../state/assistant/edits/assistant-alternatives-context.js";


export function AssistantAlternativesProvider(
    { reviews, workspace, children }: {
        reviews: readonly ArticleAlternativeReview[]; workspace?: ArticleWorkspaceState; children: ReactNode;
    }
) {
    return <AssistantAlternativesContext.Provider value={{ reviews, workspace }}>
        {children}
    </AssistantAlternativesContext.Provider>;
}
