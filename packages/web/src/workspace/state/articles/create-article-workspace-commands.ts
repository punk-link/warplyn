import type { EditorialWorkspaceClient } from "../../../application/client.js";
import type { DraftLifecycleState } from "../../drafts/useDraftLifecycle.js";
import type { ArticleWorkspaceCache } from "./cache/use-article-workspace-cache.js";
import type { ArticleWorkspaceCheckpoint } from "./drafts/use-article-workspace-checkpoint.js";
import type { ArticleComparison } from "./selection/use-article-comparison.js";
import type { ArticleWorkspaceFeedback } from "./article-workspace-feedback.js";
import { createArticleWorkspaceActions } from "./mutations/article-workspace-actions.js";


export function createArticleWorkspaceCommands(
    client: EditorialWorkspaceClient,
    draftLifecycle: DraftLifecycleState,
    cache: ArticleWorkspaceCache,
    checkpointState: ArticleWorkspaceCheckpoint,
    comparison: ArticleComparison,
    feedback: ArticleWorkspaceFeedback,
) {
    const {
        records: { articlesRef },
        replaceArticles,
        selection: { id: selectedArticleId, setId: setSelectedArticleId, persist: setPersistedSelectedArticleId },
    } = cache;
    const { checkpoint, timers, recordConflict } = checkpointState;
    const { id: comparisonArticleId, setId: setComparisonArticleId } = comparison;
    const { intl, notifyError } = feedback;

    return createArticleWorkspaceActions(
        {
            client,
            articlesRef,
            draftLifecycle,
            timers,
            checkpoint,
            replaceArticles,
            selectedArticleId,
            setSelectedArticleId,
            setPersistedSelectedArticleId,
            comparisonArticleId,
            setComparisonArticleId,
            recordConflict,
            notifyError,
            saveFailedMessage: intl.formatMessage({ id: "workspace.saveFailed" }),
        }
    );
}


export type ArticleWorkspaceCommands = ReturnType<typeof createArticleWorkspaceCommands>;
