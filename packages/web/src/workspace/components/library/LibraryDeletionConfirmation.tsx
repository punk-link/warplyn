import type { ArticleSummary } from "@skladno/shared";
import { useIntl } from "react-intl";
import { ArticleDeletionDialog } from "../article-actions/ArticleDeletionDialog.js";


export function LibraryDeletionConfirmation(
    { target, groupCount, remove, close, run }: {
        target: ArticleSummary | undefined;
        groupCount: number;
        remove?: (articleId: string) => Promise<void>;
        close: () => void;
        run: (action: () => Promise<void>) => void;
    }
) {
    const intl = useIntl();
    if (!target)
        return null;

    return <ArticleDeletionDialog
        titleId="delete-library-article-title"
        articleTitle={target.title.trim() || intl.formatMessage({ id: "article.defaultTitle" })}
        groupCount={groupCount}
        close={close}
        confirm={() => run(
            async () => {
                await (remove?.(target.id) ?? Promise.resolve());
                close();
            }
        )} />;
}

