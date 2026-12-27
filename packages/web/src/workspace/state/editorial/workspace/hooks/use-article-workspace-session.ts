import type { EditorialWorkspaceClient } from "../../../../../application/client.js";
import { useWorkspaceLayout } from "../../../preferences/hooks/useWorkspaceLayout.js";
import { useArticleWorkspace } from "../../../articles/article-workspace-state.js";
import { useWorkspaceGeneralSettings } from "../../../preferences/hooks/useWorkspaceGeneralSettings.js";
import { useUsableAiConnection } from "../../../preferences/hooks/useUsableAiConnection.js";
import { useArticleRevisions } from "../../../articles/history/article-revisions-state.js";
import { useEditorialProposal } from "../../../proposals/editorial-proposal-state.js";


export function useArticleWorkspaceSession(client: EditorialWorkspaceClient, active: boolean, locale: string) {
    const layout = useWorkspaceLayout();
    const workspace = useArticleWorkspace(client, layout.selectedArticleId, layout.setSelectedArticleId, locale);
    const generalSettings = useWorkspaceGeneralSettings(client, active);
    const hasUsableAiConnection = useUsableAiConnection(client, active);
    const revisions = useArticleRevisions(client, workspace.selectedArticle, workspace.updateRevision, workspace.save, workspace.discardDraft);
    const editorial = useEditorialProposal(client, workspace, () => layout.setView("write"));

    return { layout, workspace, generalSettings, hasUsableAiConnection, revisions, editorial };
}

