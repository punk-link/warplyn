import type { Article, GeneralSettings, PublishLimitProfile } from "@skladno/shared";


import type { ArticleRevisionsState } from "../../state/articles/history/article-revisions-state.js";
import type { ArticleWorkspaceState } from "../../state/articles/article-workspace-state.js";
import type { EditorialProposalState } from "../../state/proposals/editorial-proposal-state.js";


import type { TranslationsData } from "../../views/translations/contracts/translations-view-data.js";

import type { WorkspaceView } from "../../workspace-views.js";


export interface WorkspaceViewContent {
    view: WorkspaceView;
    article: Article;
    workspace: ArticleWorkspaceState;
    editorial: EditorialProposalState;
    revisions: ArticleRevisionsState;
    generalSettings: GeneralSettings;
    checkingClaimCount?: number;
    requestActive?: boolean;
    translationGeneration?: TranslationsData["generation"];
    publishProfile: PublishLimitProfile;
    publishProfileLabel: string;
}
