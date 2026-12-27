import { FactCheckFindingCard } from "./FactCheckFindingCard.js";
import { tone } from "../fact-check-status-tone.js";
import { FACT_CHECK_STATUS, type FactCheck, type FactCheckFinding } from "@skladno/shared";
import { useRef, useState, type ReactNode } from "react";
import { useIntl } from "react-intl";
import { formatDateTime } from "../../../../i18n/formatting.js";

import { ActivityIndicator, Badge, Banner, Button, EmptyState } from "../../../../ui/primitives.js";
import { FactCheckActions, FactCheckData, FactCheckRunSelector } from "./FactCheckRunSelector.js";

const quietScrollbar = ("[scrollbar-color:var(--color-border-strong)_transparent] [scrollbar-width:thin] [&::-webkit-scrollbar]:w-2 " +
    "[&::-webkit-scrollbar-button]:hidden [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-border-strong");


export function FactCheckView({ data, actions }: { data: FactCheckData; actions: FactCheckActions }) {
    const { factCheck, stale, historical, checkingClaimCount } = data;
    const { runAgain, resolve, proposeCorrections } = actions;
    const {
        eligible,
        selectedFindings,
        selectFinding,
        selectAll,
        findingDetails,
        findingElements,
        findingNavigation,
        activeFindingId,
        moveFinding,
    } = useFindingNavigation(factCheck, stale, historical);
    const runSelector = data.runs?.length && actions.selectRun ? <FactCheckRunSelector data={data} selectRun={actions.selectRun} /> : null;
    const { revisionLabel, formatCheckedAt } = useFactCheckLabels(data);
    if (!factCheck)
        return <FactCheckEmptyState runSelector={runSelector} checkingClaimCount={checkingClaimCount} runAgain={runAgain} />;

    const isStale = (finding: FactCheckFinding) => stale || historical || finding.stale === true;


    return <div className="mx-auto flex h-full min-h-0 w-full max-w-6xl flex-col">
        <FactCheckHeader
            data={{ ...data, factCheck }}
            actions={actions}
            selection={{ eligible, selectedFindings, selectAll }}
            revisionLabel={revisionLabel}
            runSelector={runSelector} />
        <RunningFactCheckNotice count={checkingClaimCount} previous />
        <FactCheckWarnings factCheck={factCheck} stale={stale} historical={historical} />
        <div className="mt-4 grid min-h-0 flex-1 gap-3 lg:grid-cols-[minmax(15rem,0.7fr)_minmax(0,1.3fr)]">
            <FindingIndex findings={factCheck.findings} activeFindingId={activeFindingId} selectFinding={selectFinding} />
            <div ref={findingDetails} className={`space-y-3 overflow-y-auto pr-1 ${quietScrollbar}`}>{factCheck.findings.map(
                (finding, index) => (
                    <FactCheckFindingCard
                        key={finding.occurrenceId ?? finding.claim}
                        finding={finding}
                        position={{ index, total: factCheck.findings.length }}
                        actions={{ resolve, proposeCorrections, moveFinding }}
                        view={{ stale: isStale(finding), revisionLabel, formatCheckedAt }}
                        cardRef={(element) => {
                            findingElements.current[finding.occurrenceId ?? finding.claim] = element;
                            findingNavigation.current[index] = element;
                        }} />
                )
            )}
            </div>
        </div>
    </div>;
}


function FactCheckWarnings({ factCheck, stale, historical }: Pick<FactCheckData, "stale" | "historical"> & { factCheck: FactCheck }) {
    const intl = useIntl();
    return (
        <>
            {stale && (
                <Banner className="mt-4" tone="warning">
                    <span>{intl.formatMessage({ id: "views.factCheckStale" })}</span>
                </Banner>
            )}
            {factCheck.incomplete && (
                <Banner className="mt-4" tone="warning">
                    <span>{intl.formatMessage({ id: "views.factCheckIncomplete" })}</span>
                </Banner>
            )}
            {!stale && historical && (
                <Banner className="mt-4" tone="warning">
                    <span>{intl.formatMessage({ id: "views.factCheckHistorical" })}</span>
                </Banner>
            )}
            {factCheck.findings.some((finding) => finding.checkedAt || finding.sources.some((source) => source.publishedAt)) && (
                <p className="mt-2 text-xs text-muted">{intl.formatMessage({ id: "views.factEvidenceFreshness" })}</p>
            )}
        </>
    );
}


function RunningFactCheckNotice({ count, previous }: { count: number | undefined; previous: boolean }) {
    const intl = useIntl();
    if (count === undefined)
        return null;

    const id = previous ? "views.factCheckRunningPrevious" : "views.factCheckRunningEmpty";

    return <Banner className={previous ? "mt-4" : undefined} tone="info">
        <span className="inline-flex items-center gap-2"><ActivityIndicator />{intl.formatMessage({ id }, { count })}</span>
    </Banner>;
}


function FactCheckHeader(
    {
        data,
        actions,
        selection,
        revisionLabel,
        runSelector,
    }: {
        data: FactCheckData & { factCheck: FactCheck };
        actions: FactCheckActions;
        selection: { eligible: FactCheckFinding[]; selectedFindings: FactCheckFinding[]; selectAll: () => void };
        revisionLabel: (id: string) => string;
        runSelector: ReactNode;
    }
) {
    const intl = useIntl();
    const { factCheck, revisionNumber } = data;
    const { runAgain, proposeCorrections } = actions;
    const { eligible, selectedFindings, selectAll } = selection;

    return <header className="shrink-0">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-start justify-between gap-x-4 gap-y-3 px-4 py-3">
            <div>
                <h2 className="text-base font-semibold">{intl.formatMessage({ id: "views.factCheck" })}</h2>
                <p className="text-xs text-muted">
                    {intl.formatMessage(
                        { id: "views.factCheckRevision" },
                        { revision: revisionNumber === undefined ? "—" : revisionLabel(factCheck.reviewedRevisionId ?? "") },
                    )}
                </p>
            </div>
            <div className="ml-auto flex max-w-full flex-wrap items-center justify-end gap-2">
                <div className="flex flex-wrap items-center justify-end gap-2">
                    <Button variant="secondary" onClick={runAgain}>{intl.formatMessage({ id: "views.runFactCheckAgain" })}</Button>
                    {eligible.length > 0 && <>
                        <Button variant="secondary" onClick={selectAll}>{intl.formatMessage({ id: "views.selectAllNeedingReview" })}</Button>
                        <Button disabled={selectedFindings.length === 0} onClick={() => proposeCorrections(selectedFindings)}>
                            {intl.formatMessage({ id: "views.proposeFactCorrections" }, { count: selectedFindings.length })}
                        </Button>
                    </>}
                </div>
                {runSelector}
            </div>
        </div>
    </header>;
}


function useFindingNavigation(factCheck: FactCheck | undefined, stale: boolean, historical: boolean | undefined) {
    const [selected, setSelected] = useState(new Set<string>());
    const [activeFindingId, setActiveFindingId] = useState<string>();
    const findingElements = useRef<Record<string, HTMLElement | null>>({});
    const findingDetails = useRef<HTMLDivElement>(null);
    const findingNavigation = useRef<(HTMLElement | null)[]>([]);
    const isStale = (finding: FactCheckFinding) => stale || historical || finding.stale === true;
    const eligible = (factCheck?.findings ?? []).filter(
        (finding) => !isStale(finding) &&
        !finding.resolution &&
        (finding.status === FACT_CHECK_STATUS.DISPUTED || finding.status === FACT_CHECK_STATUS.UNVERIFIABLE) &&
        finding.occurrenceId
    );
    const toggle = (id: string) => setSelected(
        (current) => {
            const next = new Set(current);
            if (next.has(id))
                next.delete(id);
            else
                next.add(id);

            return next;
        }
    );
    const selectedFindings = eligible.filter((finding) => selected.has(finding.occurrenceId!));
    const selectFinding = (finding: FactCheckFinding, toggleSelection = true) => {
        const id = finding.occurrenceId ?? finding.claim;
        setActiveFindingId(id);
        const detail = findingElements.current[id];
        const details = findingDetails.current;
        if (detail && details)
            details.scrollTo(
                {
                    top: details.scrollTop + detail.getBoundingClientRect().top - details.getBoundingClientRect().top,
                    behavior: window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
                }
            );

        if (toggleSelection && finding.occurrenceId && eligible.some((item) => item.occurrenceId === finding.occurrenceId))
            toggle(finding.occurrenceId);
    };
    const moveFinding = (direction: -1 | 1, currentIndex: number) => {
        const nextIndex =
            currentIndex < 0
                ? direction === 1
                    ? 0
                    : (factCheck?.findings ?? []).length - 1
                : (currentIndex + direction + (factCheck?.findings ?? []).length) % (factCheck?.findings ?? []).length;
        const finding = (factCheck?.findings ?? [])[nextIndex];
        if (finding)
            selectFinding(finding, false);

        findingNavigation.current[nextIndex]?.focus({ preventScroll: true });
    };
    const selectAll = () => setSelected(new Set(eligible.map((finding) => finding.occurrenceId!)));

    return { eligible, selectedFindings, selectFinding, selectAll, findingDetails, findingElements, findingNavigation, activeFindingId, moveFinding };
}


function FindingIndex(
    {
        findings,
        activeFindingId,
        selectFinding,
    }: {
        findings: FactCheckFinding[];
        activeFindingId?: string;
        selectFinding: (finding: FactCheckFinding) => void;
    }
) {
    const intl = useIntl();

    return <aside
        aria-label={intl.formatMessage({ id: "views.factCheckFindings" })}
        className={`divide-y divide-border overflow-y-auto rounded-panel border border-border ${quietScrollbar}`}
    >
        {findings.map(
            (finding) => {
                const id = finding.occurrenceId ?? finding.claim;
                const active = activeFindingId === id;
                return (
                    <button
                        type="button"
                        key={id}
                        className={`block w-full p-3 text-left text-sm hover:bg-brand-soft ${active ? "bg-brand-soft" : ""}`}
                        aria-current={active || undefined}
                        onClick={() => selectFinding(finding)}
                    >
                        <span className={`block font-semibold ${finding.resolution ? "text-muted" : ""}`}>{finding.claim}</span>
                        <Badge className="mt-2 !rounded-control border" tone={tone[finding.status]}>
                            {intl.formatMessage({ id: `views.factStatus.${finding.status}` })}
                        </Badge>
                    </button>
                );
            }
        )}
    </aside>;
}


function FactCheckEmptyState({ runSelector, checkingClaimCount, runAgain }: { runSelector: ReactNode; checkingClaimCount?: number; runAgain: () => void }) {
    const intl = useIntl();

    return <div className="mx-auto flex h-full min-h-0 w-full max-w-6xl flex-col gap-4">
        {runSelector}
        <RunningFactCheckNotice count={checkingClaimCount} previous={false} />
        <EmptyState title={intl.formatMessage({ id: "views.factCheckEmptyTitle" })}>{intl.formatMessage({ id: "views.factCheckEmpty" })}
            <Button onClick={runAgain}>{intl.formatMessage({ id: "views.runFactCheck" })}</Button>
        </EmptyState>
    </div>;
}


function useFactCheckLabels(data: FactCheckData) {
    const intl = useIntl();
    const { revisionNumber, reusedRevisionNumbers, generalSettings } = data;
    const revisionLabel = (revisionId: string) =>
        intl.formatMessage(
            { id: "views.revisionNumber" },
            { revisionNumber: reusedRevisionNumbers?.[revisionId] ?? revisionNumber ?? "—" },
        );
    const formatCheckedAt = (checkedAt: string) => generalSettings
        ? formatDateTime(checkedAt, generalSettings.interfaceLocale, generalSettings.dateFormat, generalSettings.timeFormat, generalSettings.timeZone)
        : intl.formatDate(new Date(checkedAt), { dateStyle: "medium", timeStyle: "short" });

    return { revisionLabel, formatCheckedAt };
}
