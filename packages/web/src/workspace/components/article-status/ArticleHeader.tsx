import { ArticleHeaderToolbar } from "./ArticleHeaderToolbar.js";
import { ArticleTitleEditor } from "./title/ArticleTitleEditor.js";
import { ArticleDeletionDialog } from "../article-actions/ArticleDeletionDialog.js";
import { type Article, type KeyBindingOverrides, type UpdateArticleInput } from "@skladno/shared";
import { type KeyboardEvent, type ReactNode } from "react";
import { useIntl } from "react-intl";
import type { Notifications } from "../../../notifications/contracts/notifications.js";
import { Badge } from "../../../ui/primitives.js";
import type { ArticleFilesState } from "../../state/articles/files/article-files-state.js";
import { useArticleHeaderState } from "./hooks/use-article-header-state.js";


export function ArticleHeader(
    props: {
        article: Article;
        secondaryAction?: ReactNode;
        updateArticle: (articleId: string, input: UpdateArticleInput) => Promise<unknown>;
        save: () => Promise<unknown>;
        files?: Pick<ArticleFilesState, "pending" | "saveArticle" | "loadArticle">;
        remove: (articleId: string) => Promise<void>;
        setArchived?: (articleId: string, archived: boolean) => Promise<void>;
        groupCount?: number;
        focusMode: boolean;
        setFocusMode: (value: boolean) => void;
        notifyError?: Notifications["notifyError"];
        shortcutOverrides?: KeyBindingOverrides;
    }
) {
    return <LocalizedArticleHeader {...props} />;
}


function LocalizedArticleHeader(
    { article, secondaryAction, updateArticle, save, files, remove,
        setArchived, groupCount = 1, focusMode, setFocusMode, notifyError,
        shortcutOverrides = {} }: Parameters<typeof ArticleHeader>[0]
) {
    const intl = useIntl();
    const header = useArticleHeaderState({ article, updateArticle, files, remove, setArchived, notifyError });
    return <header
        data-focus-area="article-header"
        onKeyDown={handleHeaderKeyDown}
        className="bg-editor-surface"
        aria-label={intl.formatMessage({ id: "articleHeader.metadata" })}>
        <div className="flex min-h-12 items-center gap-2 overflow-x-auto px-4 py-1.5">
            <ArticleTitleEditor editing={header.titleEditing} />
            {article.archived && <Badge className="shrink-0" tone="info">{intl.formatMessage({ id: "articleHeader.archived" })}</Badge>}
            <ArticleHeaderToolbar
                secondaryAction={secondaryAction}
                save={save}
                shortcutOverrides={shortcutOverrides}
                focusMode={focusMode}
                setFocusMode={setFocusMode}

                menu={{
                    state: header.menu,
                    files,
                    rememberFileFocus: header.fileActions.rememberFocus,
                    archive: header.archive,
                    requestDelete: header.deletion.request,
                    archived: article.archived,
                }} />
        </div>
        {header.deletion.open && (
            <ArticleDeletionDialog
                titleId="delete-article-title"
                articleTitle={header.titleEditing.displayTitle}
                groupCount={groupCount}
                close={header.deletion.close}
                confirm={() => void header.deletion.confirm()} />
        )}
    </header>;
}


function handleHeaderKeyDown(event: KeyboardEvent<HTMLElement>) {
    const target = event.target instanceof HTMLElement ? event.target : undefined;
    if ((event.key !== "ArrowLeft" && event.key !== "ArrowRight") || target instanceof HTMLInputElement || target?.closest("dialog[open]"))
        return;

    const controls = [...event.currentTarget.querySelectorAll<HTMLButtonElement>("button")];
    const index = controls.indexOf(document.activeElement as HTMLButtonElement);
    if (index < 0)
        return;

    event.preventDefault();
    controls[(index + (event.key === "ArrowRight" ? 1 : controls.length - 1)) % controls.length]?.focus();
}
