import type { ArticleSummary } from "@skladno/shared";
import { useIntl } from "react-intl";
import { ArchiveIcon, ArticleIcon, ChevronRightIcon } from "../../../ui/icons.js";
import type { ArticleAttention } from "../../state/articles/attention/combine-article-attention.js";
import { ArticleAttentionIndicator } from "../ArticleAttentionIndicator.js";


export function ArticleLibraryRowLabel(
    { article, child, childCount, expanded, attention }: {
        article: ArticleSummary; child: boolean; childCount: number; expanded: boolean; attention?: ArticleAttention;
    }
) {
    const intl = useIntl();
    const title = article.title.trim() || intl.formatMessage({ id: "article.defaultTitle" });
    const chevronClass = expanded ? "rotate-90" : "";

    if (article.archived) {
        const updatedAt = formatUpdatedAt(article.updatedAt, intl.formatMessage);
        return <span className="flex min-w-0 items-center gap-2 text-muted" title={`${title} · ${updatedAt}`}>
            {childCount > 0
                ? <ChevronRightIcon className={`size-3 shrink-0 transition-transform duration-150 motion-reduce:transition-none ${chevronClass}`} />
                : <ArchiveIcon className="size-3 shrink-0" />}
            <span className="min-w-0 flex-1 truncate text-xs font-normal leading-4">{title}</span>
            <ArticleAttentionIndicator attention={attention} />
            <span className="shrink-0 text-xs leading-4">{article.language}</span>
        </span>;
    }

    return <span className="flex gap-2">
        {childCount > 0
            ? <ChevronRightIcon className={`mt-1 size-3 shrink-0 text-muted transition-transform duration-150 motion-reduce:transition-none ${chevronClass}`} />
            : <ArticleIcon className="mt-0.5 size-4 shrink-0 text-muted" />}
        <span className="min-w-0 flex-1">
            <span className={`block truncate font-medium ${child ? "text-xs leading-4" : "text-sm leading-5"}`} title={title}>{title}</span>
            <span className="mt-0.5 flex items-center gap-1 text-xs leading-4 text-muted">
                <ArticleAttentionIndicator attention={attention} />
                <span>{[article.language, formatUpdatedAt(article.updatedAt, intl.formatMessage)].filter(Boolean).join(" · ")}</span>
            </span>
        </span>
    </span>;
}


function formatUpdatedAt(updatedAt: string, formatMessage: ReturnType<typeof useIntl>["formatMessage"]): string {
    const minutes = Math.max(0, Math.floor((Date.now() - new Date(updatedAt).getTime()) / 60_000));
    if (minutes < 1)
        return formatMessage({ id: "navigation.updatedJustNow" });

    if (minutes < 60)
        return formatMessage({ id: "navigation.updatedMinutes" }, { count: minutes });

    const hours = Math.floor(minutes / 60);
    if (hours < 24)
        return formatMessage({ id: "navigation.updatedHours" }, { count: hours });

    return formatMessage({ id: "navigation.updatedDays" }, { count: Math.floor(hours / 24) });
}
