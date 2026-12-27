import type { AssistantSkillSummary, GeneralSettings } from "@skladno/shared";


import type { ArticleFilesState } from "../../../state/articles/files/article-files-state.js";
import type { ArticleRevisionsState } from "../../../state/articles/history/article-revisions-state.js";

import type { ArticleWorkspaceState } from "../../../state/articles/article-workspace-state.js";
import type { ArticleAttention } from "../../../state/articles/attention/combine-article-attention.js";
import type { PublishingState } from "../../../state/publishing/publishing-state.js";
import type { AssistantMessagesState } from "../../../state/assistant/history/assistant-messages-state.js";
import type { WorkspaceLayoutState } from "../../../state/preferences/hooks/useWorkspaceLayout.js";
import type { EditorialProposalState } from "../../../state/proposals/editorial-proposal-state.js";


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
