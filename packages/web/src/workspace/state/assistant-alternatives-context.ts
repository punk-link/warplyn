import { createContext } from "react";
import type { ArticleAlternativeReview } from "@skladno/shared";
import type { ArticleWorkspaceState } from "./article-workspace-state.js";

export const AssistantAlternativesContext = createContext<{
    reviews: readonly ArticleAlternativeReview[];
    workspace?: ArticleWorkspaceState;
} | undefined>(undefined);
