import { ArticleDraftConflictError, ArticleRevisionConflictError, type ArticleRevision } from "@skladno/shared";
import type { EditorialWorkspaceClient } from "../../../../application/client.js";
import type { DraftLifecycleState } from "../../../drafts/hooks/useDraftLifecycle.js";
import type { ArticleWorkspaceCache } from "../cache/hooks/use-article-workspace-cache.js";
import type { ArticleWorkspaceFeedback } from "../contracts/article-workspace-feedback.js";
import { withoutDraft } from "../cache/article-workspace-articles.js";


interface ArticleDraftActionsOptions {
    client: EditorialWorkspaceClient;
    draftLifecycle: DraftLifecycleState;
    loadedArticles: ArticleWorkspaceCache["records"]["loadedArticles"];
    replaceArticles: ArticleWorkspaceCache["replaceArticles"];
    selectedArticleId: string | undefined;
    checkpoint: (articleId: string, content?: string) => Promise<void>;
    updateRevision: (articleId: string, revision: ArticleRevision) => void;
    feedback: ArticleWorkspaceFeedback;
    interfaceLocale: string;
}


export function createArticleDraftActions(
    {
        client,
        draftLifecycle,
        loadedArticles,
        replaceArticles,
        selectedArticleId,
        checkpoint,
        updateRevision,
        feedback,
        interfaceLocale,
    }: ArticleDraftActionsOptions
) {
    const { intl, notifyError } = feedback;


    async function save(articleId = selectedArticleId): Promise<ArticleRevision | undefined> {
        if (!articleId)
            return undefined;

        const session = draftLifecycle.sessionsRef.current[articleId];
        const current = loadedArticles.current.get(articleId);
        if (!current || !session)
            return undefined;

        if (current.currentRevision.content === session.content && session.draftVersion === undefined)
            return current.currentRevision;

        try {
            return await promoteCheckpointedDraft(articleId, session.content);
        } catch (error) {
            reportSaveFailure(articleId, error);
            throw error;
        }
    }


    async function promoteCheckpointedDraft(articleId: string, content: string): Promise<ArticleRevision | undefined> {
        await checkpoint(articleId, content);
        const checkpointed = draftLifecycle.sessionsRef.current[articleId];
        if (!checkpointed || checkpointed.content !== content || checkpointed.draftVersion === undefined)
            return undefined;

        draftLifecycle.send({ articleId, event: { type: "promotion-started" } });
        const revision = await client.saveArticleRevision(
            articleId,
            {
                content,
                baseRevisionId: checkpointed.baseRevisionId,
                expectedDraftVersion: checkpointed.draftVersion,
                interfaceLocale,
            }
        );
        updateRevision(articleId, revision);

        return revision;
    }


    function reportSaveFailure(articleId: string, error: unknown): void {
        if (error instanceof ArticleDraftConflictError || error instanceof ArticleRevisionConflictError)
            return;

        notifyError(error, { fallbackMessage: intl.formatMessage({ id: "workspace.saveFailed" }) });
        const session = draftLifecycle.sessionsRef.current[articleId];
        if (session)
            draftLifecycle.send(
                {
                    articleId,
                    event: { type: "failed", operation: "promotion", generation: session.generation },
                }
            );
    }


    async function discardDraft(articleId = selectedArticleId) {
        if (!articleId)
            return;

        const expectedDraftVersion = draftLifecycle.sessionsRef.current[articleId]?.draftVersion;
        if (expectedDraftVersion !== undefined)
            await client.discardArticleDraft(articleId, expectedDraftVersion);

        const current = loadedArticles.current.get(articleId);
        if (!current)
            return;

        draftLifecycle.send(
            {
                articleId,
                event: {
                    type: "use-current-revision",
                    content: current.currentRevision.content,
                    revisionId: current.currentRevisionId,
                },
            }
        );
        replaceArticles(
            (items) =>
                items.map((article) => (article.id === articleId ? withoutDraft(article) : article)),
        );
    }


    return { save, discardDraft };
}
