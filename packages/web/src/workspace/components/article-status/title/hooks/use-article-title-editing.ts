import type { Article } from "@skladno/shared";
import { useEffect, useRef, useState, type ChangeEvent, type KeyboardEvent } from "react";
import { useIntl } from "react-intl";
import type { Notifications } from "../../../../../notifications/contracts/notifications.js";


export function useArticleTitleEditing(
    article: Pick<Article, "id" | "title">,
    updateArticle: (articleId: string, input: { title: string }) => Promise<unknown>,
    reportError: (...args: Parameters<Notifications["notifyError"]>) => void,
) {
    const intl = useIntl();
    const [title, setTitle] = useState(article.title);
    const displayTitle = article.title.trim() || intl.formatMessage({ id: "article.defaultTitle" });
    const [editingTitle, setEditingTitle] = useState(false);
    const renameTimer = useRef<ReturnType<typeof setTimeout>>();
    const pendingTitle = useRef<string>();
    const selectedArticleId = useRef(article.id);
    useEffect(
        () => {
            if (selectedArticleId.current === article.id)
                return;

            selectedArticleId.current = article.id;
            setTitle(article.title);
            setEditingTitle(false);
            pendingTitle.current = undefined;
            clearTimeout(renameTimer.current);
        },
        [article.id, article.title]
    );
    useEffect(
        () => () => {
            clearTimeout(renameTimer.current);
        },
        []
    );


    function persistTitle(value: string) {
        const nextTitle = value.trim();
        if (!nextTitle || nextTitle === article.title || nextTitle === pendingTitle.current)
            return;

        pendingTitle.current = nextTitle;
        void updateArticle(article.id, { title: nextTitle })
            .catch(
                (error) => {
                    setTitle(article.title);
                    reportError(error, { fallbackMessage: intl.formatMessage({ id: "workspace.renameArticleFailed" }) });
                }
            )
            .finally(
                () => {
                    if (pendingTitle.current === nextTitle)
                        pendingTitle.current = undefined;
                }
            );
    }


    function finishTitleEditing() {
        clearTimeout(renameTimer.current);
        persistTitle(title);
        setEditingTitle(false);
        if (!title.trim())
            setTitle(article.title);
    }


    const onChange = (event: ChangeEvent<HTMLInputElement>) => {
        setTitle(event.target.value);
        clearTimeout(renameTimer.current);
        renameTimer.current = setTimeout(() => persistTitle(event.target.value), 500);
    };
    const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
        if (event.key === "Enter")
            event.currentTarget.blur();

        if (event.key === "Escape") {
            clearTimeout(renameTimer.current);
            setTitle(article.title);
            setEditingTitle(false);
        }
    };

    return { title, displayTitle, editingTitle, onChange, onKeyDown, finishTitleEditing, startEditing: () => setEditingTitle(true) };
}


export type ArticleTitleEditing = ReturnType<typeof useArticleTitleEditing>;

