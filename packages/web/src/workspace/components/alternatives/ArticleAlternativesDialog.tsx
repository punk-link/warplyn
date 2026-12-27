import type { ArticleAlternativeKind } from "@skladno/shared";
import { useIntl } from "react-intl";
import { ActivityIndicator, Button, Dialog } from "../../../ui/primitives.js";
import type { AlternativeReview } from "./contracts/alternative-review.js";


export function ArticleAlternativesDialog(
    {
        review,
        status,
        actions,
    }: {
        review: {
            kind: ArticleAlternativeKind;
            result?: AlternativeReview;
            selected?: string;
            stale?: boolean;
            title: string;
        };
        status: { pending: boolean; error: boolean; hasContent: boolean };
        actions: {
            close: () => void;
            setKind: (kind: ArticleAlternativeKind) => void;
            generate: () => Promise<void>;
            apply: (suggestion: string) => Promise<void>;
            selectSuggestion: (suggestion: string) => void;
        };
    }
) {
    const intl = useIntl();
    const { kind } = review;
    const { pending } = status;
    const { close, setKind, selectSuggestion } = actions;
    const label = intl.formatMessage({ id: "alternatives.action" });

    return <Dialog
        open
        className="flex h-[min(40rem,calc(100dvh-2rem))] w-full max-w-lg flex-col overflow-hidden"
        aria-labelledby="alternatives-title"
        onKeyDown={(event) => {
            if (event.key === "Escape") {
                event.preventDefault();
                close();
            }
        }}
        onCancel={(event) => {
            event.preventDefault();
            close();
        }}>
        <h2 id="alternatives-title" className="text-lg font-semibold">{label}</h2>
        <div className="my-4 flex flex-wrap gap-1 rounded-control bg-surface p-1" role="group" aria-label={label}>
            {(["title", "opening", "discussion"] as const).map(
                (value) => (
                    <Button
                        key={value}
                        autoFocus={value === "title"}
                        variant={kind === value ? "secondary" : "quiet"}
                        aria-pressed={kind === value}
                        disabled={pending}
                        className="flex-1"
                        onClick={() => {
                            setKind(value);
                        }}>{intl.formatMessage({ id: `alternatives.${value}` })}
                    </Button>
                )
            )}
        </div>
        <AlternativeResults review={review} status={status} selectSuggestion={selectSuggestion} />
        <AlternativeActions review={review} status={status} actions={actions} />
    </Dialog>;
}


function AlternativeResults(
    {
        review,
        status,
        selectSuggestion,
    }: Pick<Parameters<typeof ArticleAlternativesDialog>[0], "review" | "status"> & {
        selectSuggestion: (suggestion: string) => void;
    }
) {
    const intl = useIntl();
    const { kind, result, selected, stale, title } = review;
    const { pending, error } = status;

    return <div className="min-h-0 flex-1 overflow-y-auto">
        <p className="min-h-10 text-xs text-muted">{intl.formatMessage({ id: `alternatives.placement.${kind}` })}</p>
        {kind === "title" && (
            <div className="my-4 rounded-control bg-surface px-3 py-2 text-sm text-muted">
                {intl.formatMessage({ id: "alternatives.current" }, { title: title })}
            </div>
        )}
        {pending && (
            <p role="status" className="flex items-center gap-2 text-sm">
                <ActivityIndicator />{intl.formatMessage({ id: "alternatives.pending" })}
            </p>
        )}
        {error && <p role="alert">{intl.formatMessage({ id: "alternatives.error" })}</p>}
        {stale && <p role="status">{intl.formatMessage({ id: "alternatives.stale" })}</p>}
        {result?.suggestions.length === 0 && (
            <p role="status" className="my-4 text-sm text-muted">
                {intl.formatMessage({ id: "alternatives.empty" })}
            </p>
        )}
        <ul className="my-4 space-y-2">{result?.suggestions.map(
            (suggestion) => (
                <li key={suggestion}>
                    <label className={"flex cursor-pointer items-start gap-3 rounded-control border border-border p-3 text-sm " +
                            "focus-within:ring-2 focus-within:ring-inset focus-within:ring-brand"}>
                        <input
                            type="radio"
                            name="article-alternative"
                            value={suggestion}
                            checked={selected === suggestion}
                            disabled={pending || Boolean(stale)}
                            onChange={() => selectSuggestion(suggestion)}
                            className="mt-1 shrink-0 accent-brand" />
                        <span className="whitespace-pre-wrap">{suggestion}</span>
                    </label>
                </li>
            )
        )}
        </ul>
    </div>;
}


function AlternativeActions({ review, status, actions }: Parameters<typeof ArticleAlternativesDialog>[0]) {
    const intl = useIntl();
    const { result, selected, stale } = review;
    const { pending, hasContent } = status;
    const { close, generate, apply } = actions;

    return <div className="mt-3 flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-border pt-3">
        <Button variant="quiet" onClick={close}>{intl.formatMessage({ id: "alternatives.close" })}</Button>
        <Button
            className="transition-none"
            variant={result ? "secondary" : "primary"}
            disabled={pending || !hasContent}
            onClick={() => void generate()}>
            <span className="grid">
                <span className="invisible col-start-1 row-start-1" aria-hidden="true">
                    {intl.formatMessage({ id: result ? "alternatives.generate" : "alternatives.again" })}
                </span>
                <span className="col-start-1 row-start-1">
                    {intl.formatMessage({ id: result ? "alternatives.again" : "alternatives.generate" })}
                </span>
            </span>
        </Button>
        <Button
            className="transition-none"
            variant={result ? "primary" : "secondary"}
            disabled={pending || Boolean(stale) || !selected || !result}
            onClick={() => selected && void apply(selected)}>
            {intl.formatMessage({ id: "alternatives.use" })}
        </Button>
    </div>;
}
