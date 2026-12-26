import type { ArticleAlternativeReview } from "@skladno/shared";
import { useRef, useState } from "react";
import { useIntl } from "react-intl";
import { ActivityIndicator, Button } from "../../../../ui/primitives.js";
import { applyArticleAlternative, isAlternativeStale, reviewSuggestions } from "../../../state/articles/mutations/article-alternative-application.js";
import type { ArticleWorkspaceState } from "../../../state/articles/article-workspace-state.js";


export function AssistantAlternativeChoices({ review, workspace }: { review: ArticleAlternativeReview; workspace: ArticleWorkspaceState }) {
    const intl = useIntl();
    const [selected, setSelected] = useState<string>();
    const [pending, setPending] = useState(false);
    const [error, setError] = useState(false);
    const [applied, setApplied] = useState(false);
    const latest = useRef(workspace);
    latest.current = workspace;
    const stale = isAlternativeStale(workspace, review);
    const suggestions = reviewSuggestions(review);


    async function apply() {
        if (!selected || stale || pending || applied)
            return;

        setPending(true);
        setError(false);
        try {
            await applyArticleAlternative(() => latest.current, review, selected);
            setApplied(true);
        } catch {
            setError(true);
        } finally {
            setPending(false);
        }
    }


    return <div className="my-3 space-y-3">
        <p className="text-xs text-muted">{intl.formatMessage({ id: `alternatives.placement.${review.kind}` })}</p>
        {review.kind === "title" && (
            <p className="text-xs text-muted">
                {intl.formatMessage({ id: "alternatives.current" }, { title: workspace.selectedArticle?.title ?? "" })}
            </p>
        )}
        <div className="space-y-2">{suggestions.map(
            (suggestion) => (
                <label
                    key={suggestion}
                    className={"flex cursor-pointer items-start gap-3 rounded-control border border-border p-3 text-sm " +
                "focus-within:ring-2 focus-within:ring-inset focus-within:ring-brand"}>
                    <input
                        type="radio"
                        name={`assistant-alternative-${review.requestId}`}
                        checked={selected === suggestion}
                        disabled={pending || stale || applied}
                        onChange={() => setSelected(suggestion)}
                        className="mt-1 shrink-0 accent-brand" />
                    <span className="whitespace-pre-wrap">{suggestion}</span>
                </label>
            )
        )}
        </div>
        {!suggestions.length && <p role="status" className="text-xs text-muted">{intl.formatMessage({ id: "alternatives.empty" })}</p>}
        {stale && !pending && !applied && <p role="status" className="text-xs text-muted">{intl.formatMessage({ id: "alternatives.stale" })}</p>}
        {error && <p role="alert" className="text-xs">{intl.formatMessage({ id: "alternatives.error" })}</p>}
        <Button disabled={pending || stale || !selected || applied} onClick={() => void apply()}>
            {pending && <ActivityIndicator className="mr-2" />}{intl.formatMessage({ id: "alternatives.use" })}
        </Button>
        {applied && <p role="status" className="text-xs text-muted">{intl.formatMessage({ id: "assistant.response.editApplied" })}</p>}
    </div>;
}
