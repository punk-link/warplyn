import type { ReactNode } from "react";
import type { ArticleAlternativeReview } from "@skladno/shared";
import { AssistantAlternativesContext } from "../state/assistant-alternatives-context.js";
import type { ArticleWorkspaceState } from "../state/article-workspace-state.js";


export function AssistantAlternativesProvider(
    { reviews, workspace, children }: {
        reviews: readonly ArticleAlternativeReview[]; workspace?: ArticleWorkspaceState; children: ReactNode;
    }
) {
    return <AssistantAlternativesContext.Provider value={{ reviews, workspace }}>
        {children}
    </AssistantAlternativesContext.Provider>;
}
