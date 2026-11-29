import { useEffect, useRef, useState } from "react";
import { useIntl } from "react-intl";
import type { ArticleAlternativeKind } from "@skladno/shared";
import type { ArticleWorkspaceState } from "../state/article-workspace-state.js";
import { ActivityIndicator, Button, Dialog, IconButton } from "../../ui/primitives.js";
import { ArticleAlternativesIcon } from "./ArticleAlternativesIcon.js";


interface AlternativeReview {
    content: string;
    title: string;
    language?: string;
    revision: string;
    suggestions: string[];
    selected?: string;
}


export function ArticleAlternatives({ workspace }: { workspace: ArticleWorkspaceState }) {
    const intl = useIntl();
    const [open, setOpen] = useState(false);
    const [kind, setKind] = useState<ArticleAlternativeKind>("title");
    const [pending, setPending] = useState(false);
    const [error, setError] = useState(false);
    const [reviews, setReviews] = useState<Partial<Record<ArticleAlternativeKind, AlternativeReview>>>({});
    const result = reviews[kind];
    const selected = result?.selected;
    const request = useRef(0);
    const trigger = useRef<HTMLButtonElement>();
    const latest = useRef(workspace);
    latest.current = workspace;
    const article = workspace.selectedArticle;
    useEffect(() => () => {
        request.current++;
    }, []);
    if (!article)
        return null;

    const stale = result && (result.content !== workspace.content || result.title !== article.title ||
        result.language !== article.language || result.revision !== article.currentRevisionId);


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
                setReviews((current) => ({ ...current, [kind]: { ...snapshot,
                    suggestions: [...new Set(suggestions.map((text) => text.trim()))]
                        .filter((text) => text && (kind !== "title" || text !== snapshot.title.trim())) } }));
        } catch {
            if (token === request.current)
                setError(true);
        } finally {
            if (token === request.current)
                setPending(false);
        }
    }


    async function apply(suggestion: string) {
        if (!article || !result || stale)
            return;

        setPending(true);
        setError(false);
        try {
            if (kind === "title") {
                await workspace.updateArticle(article.id, { title: suggestion });
            } else {
                const saved = await workspace.save();
                if (!saved || latest.current.content !== result.content || latest.current.selectedArticle?.id !== article.id)
                    throw new Error("Article changed");

                const content = kind === "opening" ? replaceOpening(result.content, suggestion) : `${result.content.trimEnd()}\n\n${suggestion}`;
                latest.current.setContent(content);
                const revision = await latest.current.save();
                if (!revision)
                    throw new Error("save failed");
            }

            close();
        } catch {
            setError(true);
            setPending(false);
        }
    }


    const label = intl.formatMessage({ id: "alternatives.action" });
    return <>
        <IconButton
            variant="quiet"
            label={label}
            title={label}
            onClick={(event) => {
                trigger.current = event.currentTarget;
                setOpen(true);
            }}><ArticleAlternativesIcon />
        </IconButton>
        {open && (
            <Dialog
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
                    {(["title", "opening", "discussion"] as const).map((value) => (
                        <Button
                            key={value}
                            autoFocus={value === "title"}
                            variant={kind === value ? "secondary" : "quiet"}
                            aria-pressed={kind === value}
                            disabled={pending}
                            className="flex-1"
                            onClick={() => {
                                setKind(value);
                                setError(false);
                            }}>{intl.formatMessage({ id: `alternatives.${value}` })}
                        </Button>
                    ))}
                </div>
                <div className="min-h-0 flex-1 overflow-y-auto">
                    <p className="min-h-10 text-xs text-muted">{intl.formatMessage({ id: `alternatives.placement.${kind}` })}</p>
                    {kind === "title" && (
                        <div className="my-4 rounded-control bg-surface px-3 py-2 text-sm text-muted">
                            {intl.formatMessage({ id: "alternatives.current" }, { title: article.title })}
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
                    <ul className="my-4 space-y-2">{result?.suggestions.map((suggestion) => (
                        <li key={suggestion}>
                            <label className={"flex cursor-pointer items-start gap-3 rounded-control border border-border p-3 text-sm " +
                            "focus-within:ring-2 focus-within:ring-inset focus-within:ring-brand"}>
                                <input
                                    type="radio"
                                    name="article-alternative"
                                    value={suggestion}
                                    checked={selected === suggestion}
                                    disabled={pending || Boolean(stale)}
                                    onChange={() => setReviews((current) => ({ ...current, [kind]: { ...result, selected: suggestion } }))}
                                    className="mt-1 shrink-0 accent-brand" />
                                <span className="whitespace-pre-wrap">{suggestion}</span>
                            </label>
                        </li>
                    ))}
                    </ul>
                </div>
                <div className="mt-3 flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-border pt-3">
                    <Button variant="quiet" onClick={close}>{intl.formatMessage({ id: "alternatives.close" })}</Button>
                    <Button
                        className="transition-none"
                        variant={result ? "secondary" : "primary"}
                        disabled={pending || !workspace.content.trim()}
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
                </div>
            </Dialog>
        )}
    </>;
}


function replaceOpening(content: string, suggestion: string): string {
    const paragraphPattern = /\S[\s\S]*?(?=\r?\n\s*\r?\n|$)/g;
    const structuralPattern = /^(?:#{1,6}\s|```|~~~|>|[-*+]\s|\d+[.)]\s|\|)/;
    const match = [...content.matchAll(paragraphPattern)][0];
    if (match && !structuralPattern.test(match[0]))
        return content.slice(0, match.index) + suggestion + content.slice(match.index + match[0].length);

    return `${suggestion}\n\n${content}`;
}
