import { useEffect, useRef, useState } from "react";
import { useIntl } from "react-intl";
import type { Article, UpdateArticleInput } from "@skladno/shared";
import type { Notifications } from "../../../../notifications/contracts/notifications.js";
import type { ArticleFilesState } from "../../../state/articles/files/article-files-state.js";
import { useArticleActionsMenu } from "../../hooks/use-article-actions-menu.js";
import { useArticleTitleEditing } from "../title/hooks/use-article-title-editing.js";


export function useArticleHeaderState(
    {
        article,
        updateArticle,
        files,
        remove,
        setArchived = async () => undefined,
        notifyError,
    }: {
        article: Article;
        updateArticle: (id: string, input: UpdateArticleInput) => Promise<unknown>;
        files?: Pick<ArticleFilesState, "pending" | "saveArticle" | "loadArticle">;
        remove: (id: string) => Promise<void>;
        setArchived?: (id: string, archived: boolean) => Promise<void>;
        notifyError?: Notifications["notifyError"];
    }
) {
    const intl = useIntl();

    const reportError = notifyError ?? (() => undefined);

    const [deleteConfirmationOpen, setDeleteConfirmationOpen] = useState(false);

    const actionsMenu = useArticleActionsMenu();

    const { moreActions } = actionsMenu;

    const [fileFocusTarget, setFileFocusTarget] = useState<HTMLElement>();

    const selectedArticleId = useRef(article.id);

    useEffect(
        () => {
            if (files?.pending || !fileFocusTarget)
                return;

            fileFocusTarget.focus();
            setFileFocusTarget(undefined);
        },
        [files?.pending, fileFocusTarget]
    );

    const titleEditing = useArticleTitleEditing(article, updateArticle, reportError);

    useEffect(
        () => {
            if (selectedArticleId.current === article.id)
                return;

            selectedArticleId.current = article.id;
            setDeleteConfirmationOpen(false);
        },
        [article.id, article.title]
    );


    async function confirmDelete() {
        try {
            await remove(article.id);
            setDeleteConfirmationOpen(false);
        } catch (error) {
            reportError(error, { fallbackMessage: intl.formatMessage({ id: "workspace.deleteArticleFailed" }) });
        }
    }


    async function archive() {
        try {
            await setArchived(article.id, !article.archived);
        } catch (error) {
            reportError(error, { fallbackMessage: intl.formatMessage({ id: "workspace.updateArticleFailed" }) });
        }
    }


    return {
        titleEditing,
        menu: actionsMenu,
        deletion: {
            open: deleteConfirmationOpen,
            request: () => setDeleteConfirmationOpen(true),
            close: () => setDeleteConfirmationOpen(false),
            confirm: confirmDelete,
        },
        fileActions: { rememberFocus: () => setFileFocusTarget(moreActions.current ?? undefined) },
        archive,
    };
}

