import { useIntl } from "react-intl";
import type { EditorialWorkspaceClient } from "../../../application/client.js";
import { useNotifications } from "../../../notifications/NotificationProvider.js";
import { useDraftLifecycle } from "../../drafts/useDraftLifecycle.js";
import { useArticleWorkspaceCache } from "./cache/use-article-workspace-cache.js";
import { useArticleWorkspaceCheckpoint } from "./drafts/use-article-workspace-checkpoint.js";
import { createArticleRevisionActions } from "./drafts/create-article-revision-actions.js";
import { useArticleComparison } from "./selection/use-article-comparison.js";
import { createArticleWorkspaceCommands } from "./create-article-workspace-commands.js";
import { createArticleWorkspaceState } from "./create-article-workspace-state.js";

export { getArticleContentForWorkspace, sortArticlesByActivity } from "./article-workspace-articles.js";


export function useArticleWorkspace(
    client: EditorialWorkspaceClient,
    preferredSelectedArticleId: string | undefined,
    setPersistedSelectedArticleId: (articleId: string | undefined) => void,
    interfaceLocale: string,
) {
    const intl = useIntl();
    const { notify, notifyError } = useNotifications();
    const feedback = { intl, notify, notifyError };
    const draftLifecycle = useDraftLifecycle();
    const cache = useArticleWorkspaceCache(
        client,
        draftLifecycle,
        { preferredId: preferredSelectedArticleId, persist: setPersistedSelectedArticleId },
        feedback,
    );
    const comparison = useArticleComparison(cache.selection.id);
    const checkpoint = useArticleWorkspaceCheckpoint(client, draftLifecycle, cache);
    const revisions = createArticleRevisionActions(
        client,
        draftLifecycle,
        cache,
        checkpoint,
        feedback,
        interfaceLocale,
    );
    const actions = createArticleWorkspaceCommands(client, draftLifecycle, cache, checkpoint, comparison, feedback);

    return createArticleWorkspaceState(cache, draftLifecycle, checkpoint, revisions, actions, comparison);
}


export type ArticleWorkspaceState = ReturnType<typeof useArticleWorkspace>;
