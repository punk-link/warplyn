import type { ArticleAlternativeReview } from "@skladno/shared";
import { createContext } from "react";
import type { ArticleWorkspaceState } from "../../articles/article-workspace-state.js";

export const AssistantAlternativesContext = createContext<{
    reviews: readonly ArticleAlternativeReview[];
    workspace?: ArticleWorkspaceState;
} | undefined>(undefined);
