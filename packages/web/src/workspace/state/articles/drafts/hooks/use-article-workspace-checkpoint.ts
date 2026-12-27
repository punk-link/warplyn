import { ArticleDraftConflictError, ArticleRevisionConflictError } from "@skladno/shared";
import { useEffect, useRef } from "react";
import type { EditorialWorkspaceClient } from "../../../../../application/client.js";
import { getDesktopTelemetryClient } from "../../../../../application/desktop-client.js";
import { createDraftCheckpointTelemetry } from "../../../../drafts/draft-checkpoint-telemetry.js";
import type { DraftLifecycleState } from "../../../../drafts/hooks/useDraftLifecycle.js";
import { createArticleCheckpoint } from "../create-article-checkpoint.js";
import type { ArticleWorkspaceCache } from "../../cache/hooks/use-article-workspace-cache.js";


export function useArticleWorkspaceCheckpoint(
    client: EditorialWorkspaceClient,
    draftLifecycle: DraftLifecycleState,
    cache: ArticleWorkspaceCache,
) {
    const {
        replaceArticles,
        records: { loadedArticles },
        selection: { id: selectedArticleId },
    } = cache;
    const queues = useRef(new Map<string, Promise<void>>());
    const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
    const checkpointTelemetry = useRef(createDraftCheckpointTelemetry(getDesktopTelemetryClient()));
    const checkpointRef = useRef<(articleId: string) => Promise<void>>(() => Promise.resolve());


    function recordConflict(
        articleId: string,
        error: ArticleDraftConflictError | ArticleRevisionConflictError,
        localContent: string,
    ) {
        const persistedDraft = error instanceof ArticleDraftConflictError ? error.draft : error.article.draft;
        draftLifecycle.send(
            {
                articleId,
                event: { type: "conflicted", conflict: { article: error.article, draft: persistedDraft, localContent } },
            }
        );
    }


    const { checkpoint, scheduleCheckpoint } = createArticleCheckpoint(
        {
            client,
            draftLifecycle,
            timers,
            queues,
            loadedArticles,
            checkpointTelemetry,
            replaceArticles,
            recordConflict,
        }
    );
    checkpointRef.current = checkpoint;
    useEffect(
        () => {
            function saveWhenHidden() {
                if (document.visibilityState === "hidden" && selectedArticleId)
                    void checkpointRef.current(selectedArticleId).catch(() => undefined);
            }


            document.addEventListener("visibilitychange", saveWhenHidden);
            return () => document.removeEventListener("visibilitychange", saveWhenHidden);
        },
        [selectedArticleId]
    );
    useEffect(
        () => () => {
            timers.current.forEach(clearTimeout);
            checkpointTelemetry.current.dispose();
        },
        [],
    );

    return { checkpoint, scheduleCheckpoint, recordConflict, timers };
}


export type ArticleWorkspaceCheckpoint = ReturnType<typeof useArticleWorkspaceCheckpoint>;
