import { ArticleAlternativesDialog } from "./ArticleAlternativesDialog.js";
import type { AlternativeReview } from "./contracts/alternative-review.js";
import type { ArticleAlternativeKind } from "@skladno/shared";
import { useEffect, useRef, useState } from "react";
import { useIntl } from "react-intl";
import { IconButton } from "../../../ui/primitives.js";
import { applyArticleAlternative, isAlternativeStale, reviewSuggestions } from "../../state/articles/mutations/article-alternative-application.js";
import type { ArticleWorkspaceState } from "../../state/articles/article-workspace-state.js";
import { ArticleAlternativesIcon } from "./ArticleAlternativesIcon.js";


export function ArticleAlternatives({ workspace }: { workspace: ArticleWorkspaceState }) {
    const intl = useIntl();
    const model = useArticleAlternatives(workspace);
    if (!model)
        return null;

    const label = intl.formatMessage({ id: "alternatives.action" });

    return <>
        <IconButton
            variant="quiet"
            label={label}
            title={label}
            onClick={(event) => model.actions.open(event.currentTarget)}><ArticleAlternativesIcon />
        </IconButton>
        {model.status.open && <ArticleAlternativesDialog {...model} />}
    </>;
}


function useArticleAlternatives(workspace: ArticleWorkspaceState) {
    const [open, setOpen] = useState(false);
    const [kind, setKind] = useState<ArticleAlternativeKind>("title");
    const [pending, setPending] = useState(false);
    const [error, setError] = useState(false);
    const [reviews, setReviews] = useState<Partial<Record<ArticleAlternativeKind, AlternativeReview>>>({});
    const result = reviews[kind];
    const { request, trigger, latest } = useAlternativeRequests(workspace);
    const article = workspace.selectedArticle;
    if (!article)
        return null;

    const review = result ? { ...result, kind, baseRevisionId: result.revision } : undefined;
    const stale = review && isAlternativeStale(workspace, review);


    function close() {
        request.current++;
        setOpen(false);
        setPending(false);
        setReviews({});
        setError(false);
        trigger.current?.focus();
    }


    async function generate() {
        if (!article)
            return;

        const token = ++request.current;
        const snapshot = { content: workspace.content, title: article.title, language: article.language, revision: article.currentRevisionId };
        setPending(true);
        setError(false);
        try {
            const suggestions = await workspace.generateAlternatives({ kind, baseRevisionId: snapshot.revision, content: snapshot.content });
            if (token === request.current)
                setReviews(
                    (current) => ({
                        ...current,
                        [kind]: {
                            ...snapshot,
                            suggestions: reviewSuggestions({ kind, title: snapshot.title, suggestions })
                        }
                    })
                );
        } catch {
            if (token === request.current)
                setError(true);
        } finally {
            if (token === request.current)
                setPending(false);
        }
    }


    async function apply(suggestion: string) {
        if (!review || stale)
            return;

        setPending(true);
        setError(false);
        try {
            await applyArticleAlternative(() => latest.current, review, suggestion);

            close();
        } catch {
            setError(true);
            setPending(false);
        }
    }


    return {
        review: { kind, result, selected: result?.selected, stale, title: article.title },
        status: { open, pending, error, hasContent: Boolean(workspace.content.trim()) },
        actions: {
            close,
            generate,
            apply,
            open: (element: HTMLButtonElement) => {
                trigger.current = element;
                setOpen(true);
            },
            setKind: (value: ArticleAlternativeKind) => {
                setKind(value);
                setError(false);
            },
            selectSuggestion: (suggestion: string) => setReviews((current) => ({ ...current, [kind]: { ...result!, selected: suggestion } }))
        },
    };
}


function useAlternativeRequests(workspace: ArticleWorkspaceState) {
    const request = useRef(0);
    const trigger = useRef<HTMLButtonElement>();
    const latest = useRef(workspace);
    latest.current = workspace;
    useEffect(
        () => () => {
            request.current++;
        },
        []
    );

    return { request, trigger, latest };
}
