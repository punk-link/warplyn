import type { ArticleSummary } from "@skladno/shared";
import type { ReactNode } from "react";
import { useIntl } from "react-intl";
import { ArchiveIcon, ChevronRightIcon } from "../../../ui/icons.js";
import { DisclosureRegion } from "../../../ui/primitives.js";


function ArchivedArticleSection(
    {
        count,
        expanded,
        archiveOnly,
        toggle,
        children,
    }: {
        count: number;
        expanded: boolean;
        archiveOnly: boolean;
        toggle: () => void;
        children: ReactNode;
    }
) {
    const intl = useIntl();
    return <section className={archiveOnly ? "shrink-0" : "mt-auto shrink-0 border-t border-border pt-4"}>
        {archiveOnly
            ? <p className="px-2 text-micro font-semibold uppercase tracking-overline text-muted">{intl.formatMessage({ id: "navigation.archived" }, { count })}</p>
            : (
                <button
                    className={("flex w-full items-center gap-2 px-2 text-micro font-semibold uppercase tracking-overline text-muted " +
                        "focus-visible:outline focus-visible:outline-brand")}
                    type="button"
                    aria-expanded={expanded}
                    onClick={toggle}>
                    <ChevronRightIcon className={`size-3 transition-transform ${expanded ? "rotate-90" : ""}`} />
                    <ArchiveIcon className="size-3 shrink-0" />{intl.formatMessage(
                        { id: "navigation.archived" },
                        { count }
                    )}
                </button>
            )}
        <DisclosureRegion expanded={expanded} duration="150"><div className="mt-2 space-y-0.5">{children}</div></DisclosureRegion>
    </section>;
}


export function ArticleLibraryNavigation(
    { pinnedRoots, recentRoots, archivedRoots, archivedOpen, setArchivedOpen, query, archivedContent, empty, renderRoots, archiveOnly = false }: {
        pinnedRoots: ArticleSummary[];
        recentRoots: ArticleSummary[];
        archivedRoots: ArticleSummary[];
        archivedOpen: boolean;
        setArchivedOpen: (update: (current: boolean) => boolean) => void;
        query: string;
        archivedContent: ReactNode;
        empty: boolean;
        renderRoots: (items: ArticleSummary[]) => ReactNode;
        archiveOnly?: boolean;
    }
) {
    const intl = useIntl();
    const archiveExpanded = archiveOnly || archivedOpen || Boolean(query);

    return <nav className={("flex min-h-0 flex-1 flex-col overflow-y-auto px-2 py-2 [&>div]:shrink-0 [&>p]:shrink-0 " +
        "[scrollbar-color:var(--color-border-strong)_transparent] [scrollbar-width:thin] " +
        "[&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-button]:hidden [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-border-strong")} aria-label={intl.formatMessage({ id: "navigation.articleLibraryNav" })}>
        {pinnedRoots.length > 0 && <>
            <p className="px-2 text-micro font-semibold uppercase tracking-overline text-muted">{intl.formatMessage({ id: "navigation.pinned" })}</p>
            <div className="mt-2 space-y-0.5">{renderRoots(pinnedRoots)}</div>
        </>}
        {recentRoots.length > 0 && <>
            <p className="mt-4 px-2 text-micro font-semibold uppercase tracking-overline text-muted first:mt-0">{intl.formatMessage({ id: "navigation.recent" })}</p>
            <div className="mt-2 space-y-0.5">{renderRoots(recentRoots)}</div>
        </>}
        {archivedRoots.length > 0 && (
            <ArchivedArticleSection
                count={archivedRoots.length}
                expanded={archiveExpanded}
                archiveOnly={archiveOnly}
                toggle={() => setArchivedOpen((open) => !open)}>{archivedContent}
            </ArchivedArticleSection>
        )}
        {query && empty && <p className="px-2 py-5 text-sm text-muted">{intl.formatMessage({ id: "navigation.noArticlesMatch" })}</p>}
        {archiveOnly && !query && archivedRoots.length === 0 && <p className="px-2 py-5 text-sm text-muted">{intl.formatMessage({ id: "navigation.noArchivedArticles" })}</p>}
    </nav>;
}
