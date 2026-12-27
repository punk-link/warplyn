import { ArticleDraftConflictError, ArticleRevisionConflictError, type Article, type ArticleSummary } from "@skladno/shared";
import type { MutableRefObject } from "react";
import type { EditorialWorkspaceClient } from "../../../../application/client.js";
import type { createDraftCheckpointTelemetry } from "../../../drafts/draft-checkpoint-telemetry.js";
import type { useDraftLifecycle } from "../../../drafts/hooks/useDraftLifecycle.js";
import { withoutDraft } from "../cache/article-workspace-articles.js";


interface CheckpointContext {
    client: EditorialWorkspaceClient;
    draftLifecycle: ReturnType<typeof useDraftLifecycle>;
    timers: MutableRefObject<Map<string, ReturnType<typeof setTimeout>>>;
    queues: MutableRefObject<Map<string, Promise<void>>>;
    loadedArticles: MutableRefObject<Map<string, Article>>;
    checkpointTelemetry: MutableRefObject<ReturnType<typeof createDraftCheckpointTelemetry>>;
    replaceArticles: (update: (items: (Article | ArticleSummary)[]) => (Article | ArticleSummary)[]) => void;
    recordConflict: (articleId: string, error: ArticleDraftConflictError | ArticleRevisionConflictError, content: string) => void;
}


export function createArticleCheckpoint(
    { client, draftLifecycle, timers, queues, loadedArticles, checkpointTelemetry, replaceArticles, recordConflict }: CheckpointContext
) {
    function checkpoint(articleId: string, content = draftLifecycle.sessionsRef.current[articleId]?.content ?? ""): Promise<void> {
        clearTimeout(timers.current.get(articleId));
        const session = draftLifecycle.sessionsRef.current[articleId];
        if (!session)
            return Promise.resolve();

        const generation = session.generation;
        const preceding = queues.current.get(articleId) ?? Promise.resolve();
        const task = preceding.then(
            async () => {
                const current = loadedArticles.current.get(articleId);
                const latest = draftLifecycle.sessionsRef.current[articleId];
                if (!current || !latest)
                    return;

                draftLifecycle.send({ articleId, event: { type: "checkpoint-started", generation } });
                const expectedDraftVersion = latest.draftVersion;
                if (content === current.currentRevision.content) {
                    if (expectedDraftVersion !== undefined) {
                        await checkpointTelemetry.current.persist(() => client.discardArticleDraft(articleId, expectedDraftVersion));
                        replaceArticles((items) => items.map((article) => article.id === articleId ? withoutDraft(article) : article));
                    }

                    draftLifecycle.send({ articleId, event: { type: "checkpoint-discarded", generation } });
                    return;
                }

                if (current.draft && current.draft.content === content && current.draft.baseRevisionId === latest.baseRevisionId) {
                    draftLifecycle.send({ articleId, event: { type: "checkpointed", generation, draftVersion: current.draft.version } });
                    return;
                }

                const savedDraft = await checkpointTelemetry.current.persist(
                    () => client.saveArticleDraft(
                        articleId,
                        {
                            content,
                            baseRevisionId: latest.baseRevisionId,
                            ...(expectedDraftVersion === undefined ? {} : { expectedDraftVersion }),
                        }
                    )
                );
                replaceArticles((items) => items.map((article) => article.id === articleId ? { ...article, draft: savedDraft } : article));
                draftLifecycle.send({ articleId, event: { type: "checkpointed", generation, draftVersion: savedDraft.version } });
            }
        ).catch(
            (error: unknown) => {
                if (error instanceof ArticleDraftConflictError || error instanceof ArticleRevisionConflictError)
                    recordConflict(articleId, error, draftLifecycle.sessionsRef.current[articleId]?.content ?? content);
                else
                    draftLifecycle.send({ articleId, event: { type: "failed", operation: "checkpoint", generation } });

                throw error;
            }
        );

        queues.current.set(articleId, task.then(() => undefined, () => undefined));

        return task;
    }


    function scheduleCheckpoint(articleId: string, content: string) {
        clearTimeout(timers.current.get(articleId));
        timers.current.set(articleId, setTimeout(() => void checkpoint(articleId, content).catch(() => undefined), 750));
    }


    return { checkpoint, scheduleCheckpoint };
}
