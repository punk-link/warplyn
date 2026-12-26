import type { AssistantSkillSummary, GeneralSettings } from "@skladno/shared";


import type { ArticleFilesState } from "../../state/articles/article-files-state.js";
import type { ArticleRevisionsState } from "../../state/articles/article-revisions-state.js";

import type { ArticleWorkspaceState } from "../../state/articles/article-workspace-state.js";
import type { ArticleAttention } from "../../state/articles/combine-article-attention.js";
import type { PublishingState } from "../../state/articles/publishing-state.js";
import type { AssistantMessagesState } from "../../state/assistant/assistant-messages-state.js";
import type { WorkspaceLayoutState } from "../../state/preferences/useWorkspaceLayout.js";
import type { EditorialProposalState } from "../../state/proposals/editorial-proposal-state.js";


export interface WorkspaceScreenContent {
    attention: Record<string, ArticleAttention>;
    layout: WorkspaceLayoutState;
    workspace: ArticleWorkspaceState;
    assistant: AssistantMessagesState;
    editorial: EditorialProposalState;
    revisions: ArticleRevisionsState;
    publishing: PublishingState;
    articleFiles: ArticleFilesState;
    generalSettings: GeneralSettings;
    authorSkills: readonly AssistantSkillSummary[];
}
