import { useState } from "react";
import type { StyleProfileViewActions } from "../../contracts/style-profile-view-actions.js";
import type { StyleProfileOperationRunner } from "../contracts/style-profile-operation-runner.js";


export function useStyleProfileConfirmations(
    articleId: string | undefined,
    remove: StyleProfileViewActions["remove"],
    snapshotArticleRevision: NonNullable<StyleProfileViewActions["snapshotArticleRevision"]>,
    run: StyleProfileOperationRunner,
) {
    const [removingId, setRemovingId] = useState<string>();
    const [snapshotRevisionId, setSnapshotRevisionId] = useState<string>();
    const confirmRemove = () => {
        if (!removingId)
            return;

        const id = removingId;
        setRemovingId(undefined);
        run(`remove:${id}`, () => remove(id));
    };
    const confirmSnapshot = () => {
        if (!snapshotRevisionId || !articleId)
            return;

        const revisionId = snapshotRevisionId;
        setSnapshotRevisionId(undefined);
        run(`snapshot:${revisionId}`, () => snapshotArticleRevision(articleId, revisionId));
    };

    return {
        data: { removingId, snapshotRevisionId },
        selectRemoval: setRemovingId,
        actions: {
            onCloseRemove: () => setRemovingId(undefined),
            onConfirmRemove: confirmRemove,
            onCloseSnapshot: () => setSnapshotRevisionId(undefined),
            onSelectSnapshot: setSnapshotRevisionId,
            onConfirmSnapshot: confirmSnapshot,
        },
    };
}
