import type { ArticleSummary } from "@skladno/shared";
import type { DragEvent } from "react";


export function handlePinnedArticleDrop(
    event: DragEvent<HTMLDivElement>,
    article: ArticleSummary,
    draggedArticleId: string | undefined,
    pinnedRoots: ArticleSummary[],
    reorderPinned: ((articleIds: string[]) => Promise<void>) | undefined,
    run: (action: () => Promise<void>) => void,
) {
    event.preventDefault();
    if (!draggedArticleId || draggedArticleId === article.id || !reorderPinned)
        return;

    const dragged = pinnedRoots.find((item) => item.id === draggedArticleId);
    if (!dragged)
        return;

    const next = pinnedRoots.filter((item) => item.id !== draggedArticleId);
    next.splice(
        next.findIndex((item) => item.id === article.id),
        0,
        dragged,
    );
    run(() => reorderPinned(next.map((item) => item.id)));
}
