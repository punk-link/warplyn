import { useRef, useState } from "react";
import { FACT_CHECK_STATUS, type FactCheck, type FactCheckFinding } from "@skladno/shared";
import { ActivityIndicator, Badge, Banner, Button, EmptyState, IconButton, Status } from "../../ui/primitives.js";
import { ChevronRightIcon } from "../../ui/icons.js";
import { useIntl } from "react-intl";
import { formatDateTime } from "../../i18n/formatting.js";
import { FactCheckData, FactCheckActions, FactCheckRunSelector } from "./FactCheckRunSelector.js";

const tone = {
    [FACT_CHECK_STATUS.SUPPORTED]: "success",
    [FACT_CHECK_STATUS.DISPUTED]: "error",
    [FACT_CHECK_STATUS.UNVERIFIABLE]: "warning",
} as const;

const quietScrollbar = ("[scrollbar-color:var(--color-border-strong)_transparent] [scrollbar-width:thin] [&::-webkit-scrollbar]:w-2 " +
    "[&::-webkit-scrollbar-button]:hidden [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-border-strong");


export function FactCheckView({ data, actions }: { data: FactCheckData; actions: FactCheckActions }) {
    const { factCheck, revisionNumber, reusedRevisionNumbers, stale, historical, generalSettings, checkingClaimCount } = data;
    const { runAgain, resolve, proposeCorrections } = actions;
    const intl = useIntl();
    const [selected, setSelected] = useState(new Set<string>());
    const [activeFindingId, setActiveFindingId] = useState<string>();
    const findingElements = useRef<Record<string, HTMLElement | null>>({});
    const findingDetails = useRef<HTMLDivElement>(null);
    const runSelector = data.runs?.length && actions.selectRun ? <FactCheckRunSelector data={data} selectRun={actions.selectRun} /> : null;
    const findingNavigation = useRef<(HTMLElement | null)[]>([]);
    const revisionLabel = (revisionId: string) => intl.formatMessage({ id: "views.revisionNumber" }, { revisionNumber: reusedRevisionNumbers?.[revisionId] ?? revisionNumber ?? "—" });
    const formatCheckedAt = (checkedAt: string) => generalSettings
        ? formatDateTime(checkedAt, generalSettings.interfaceLocale, generalSettings.dateFormat, generalSettings.timeFormat, generalSettings.timeZone)
        : intl.formatDate(new Date(checkedAt), { dateStyle: "medium", timeStyle: "short" });
    if (!factCheck)
        return <div className="mx-auto flex h-full min-h-0 w-full max-w-6xl flex-col gap-4">
            {runSelector}
            <RunningFactCheckNotice count={checkingClaimCount} previous={false} />
            <EmptyState title={intl.formatMessage({ id: "views.factCheckEmptyTitle" })}>{intl.formatMessage({ id: "views.factCheckEmpty" })}
                <Button onClick={runAgain}>{intl.formatMessage({ id: "views.runFactCheck" })}</Button>
            </EmptyState>
        </div>;

    const isStale = (finding: FactCheckFinding) => stale || historical || finding.stale === true;
    const eligible = factCheck.findings.filter(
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
            details.scrollTo({ top: details.scrollTop + detail.getBoundingClientRect().top - details.getBoundingClientRect().top, behavior: window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });

        if (toggleSelection && finding.occurrenceId && eligible.some((item) => item.occurrenceId === finding.occurrenceId))
            toggle(finding.occurrenceId);
    };
    const moveFinding = (direction: -1 | 1, currentIndex: number) => {
        const nextIndex = currentIndex < 0 ? (direction === 1 ? 0 : factCheck.findings.length - 1) : (currentIndex + direction + factCheck.findings.length) % factCheck.findings.length;
        const finding = factCheck.findings[nextIndex];
        if (finding)
            selectFinding(finding, false);

        findingNavigation.current[nextIndex]?.focus({ preventScroll: true });
    };
    const getResolutionMessage = (resolution: NonNullable<FactCheckFinding["resolution"]>) => intl.formatMessage({ id: `views.factResolution.${resolution}` as never });

    return <div className="mx-auto flex h-full min-h-0 w-full max-w-6xl flex-col">
        <header className="shrink-0">
            <div className="mx-auto flex w-full max-w-6xl flex-wrap items-start justify-between gap-x-4 gap-y-3 px-4 py-3">
                <div>
                    <h2 className="text-base font-semibold">{intl.formatMessage({ id: "views.factCheck" })}</h2>
                    <p className="text-xs text-muted">{intl.formatMessage({ id: "views.factCheckRevision" }, { revision: revisionNumber === undefined ? "—" : revisionLabel(factCheck.reviewedRevisionId ?? "") })}</p>
                </div>
                <div className="ml-auto flex max-w-full flex-wrap items-center justify-end gap-2">
                    <div className="flex flex-wrap items-center justify-end gap-2">
                        <Button variant="secondary" onClick={runAgain}>{intl.formatMessage({ id: "views.runFactCheckAgain" })}</Button>
                        {eligible.length > 0 && <>
                            <Button variant="secondary" onClick={() => setSelected(new Set(eligible.map((finding) => finding.occurrenceId!)))}>{intl.formatMessage({ id: "views.selectAllNeedingReview" })}</Button>
                            <Button disabled={selectedFindings.length === 0} onClick={() => proposeCorrections(selectedFindings)}>{intl.formatMessage({ id: "views.proposeFactCorrections" }, { count: selectedFindings.length })}</Button>
                        </>}
                    </div>
                    {runSelector}
                </div>
            </div>
        </header>
        <RunningFactCheckNotice count={checkingClaimCount} previous />
        <FactCheckWarnings factCheck={factCheck} stale={stale} historical={historical} />
        <div className="mt-4 grid min-h-0 flex-1 gap-3 lg:grid-cols-[minmax(15rem,0.7fr)_minmax(0,1.3fr)]">
            <aside aria-label={intl.formatMessage({ id: "views.factCheckFindings" })} className={`divide-y divide-border overflow-y-auto rounded-panel border border-border ${quietScrollbar}`}>{factCheck.findings.map(
                (finding) => {
                    const id = finding.occurrenceId ?? finding.claim;
                    const active = activeFindingId === id;
                    return <button
                        type="button"
                        key={id}
                        className={`block w-full p-3 text-left text-sm hover:bg-brand-soft ${active ? "bg-brand-soft" : ""}`}
                        aria-current={active || undefined}
                        onClick={() => selectFinding(finding)}>
                        <span className={`block font-semibold ${finding.resolution ? "text-muted" : ""}`}>{finding.claim}</span>
                        <Badge className="mt-2 !rounded-control border" tone={tone[finding.status]}>{intl.formatMessage({ id: `views.factStatus.${finding.status}` })}</Badge>
                    </button>;
                }
            )}
            </aside>
            <div ref={findingDetails} className={`space-y-3 overflow-y-auto pr-1 ${quietScrollbar}`}>{factCheck.findings.map(
                (finding, index) => {
                    const id = finding.occurrenceId ?? finding.claim;
                    return <article
                        className="scroll-mt-4 rounded-panel border border-border bg-surface-raised p-3"
                        key={id}
                        tabIndex={-1}
                        ref={(element) => {
                            findingElements.current[id] = element;
                            findingNavigation.current[index] = element;
                        }}>
                        <div className="flex flex-wrap items-start justify-between gap-3">
                            <Status compact label={intl.formatMessage({ id: `views.factStatus.${finding.status}` })} tone={tone[finding.status]}>
                                {finding.importance && <span className="ml-2">{intl.formatMessage({ id: "views.factImportance" }, { importance: finding.importance })}</span>}
                                {finding.resolution && <span className="ml-2">{getResolutionMessage(finding.resolution)}</span>}
                            </Status>
                            <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
                                {factCheck.findings.length > 1 && (
                                    <nav className="flex gap-1" aria-label={intl.formatMessage({ id: "views.findingNavigation" })}>
                                        <IconButton
                                            variant="quiet"
                                            label={intl.formatMessage({ id: "views.previousFinding" })}
                                            title={intl.formatMessage({ id: "views.previousFinding" })}
                                            onClick={() => moveFinding(-1, index)}><ChevronRightIcon className="size-4 rotate-180" />
                                        </IconButton>
                                        <IconButton
                                            variant="quiet"
                                            label={intl.formatMessage({ id: "views.nextFinding" })}
                                            title={intl.formatMessage({ id: "views.nextFinding" })}
                                            onClick={() => moveFinding(1, index)}><ChevronRightIcon className="size-4" />
                                        </IconButton>
                                    </nav>
                                )}
                                {!finding.resolution &&
                            !isStale(finding) &&
                            finding.occurrenceId && (
                                    <div className="flex flex-wrap gap-2">
                                        {(finding.status === FACT_CHECK_STATUS.DISPUTED || finding.status === FACT_CHECK_STATUS.UNVERIFIABLE) &&
                                    <Button onClick={() => proposeCorrections([finding])}>{intl.formatMessage({ id: "views.proposeFactCorrection" })}</Button>}
                                        <Button variant="secondary" onClick={() => void resolve(finding.occurrenceId!, "accepted_as_written")}>
                                            {intl.formatMessage({ id: "views.acceptFactAsWritten" })}
                                        </Button>
                                        <Button variant="secondary" onClick={() => void resolve(finding.occurrenceId!, "evidence_accepted")}>
                                            {intl.formatMessage({ id: "views.acceptFactEvidence" })}
                                        </Button>
                                    </div>
                                )
                                }
                            </div>
                        </div>
                        {finding.reusedFromRevisionId && <p className="mt-2 text-sm text-muted">{intl.formatMessage({ id: "views.factEvidenceReused" }, { revision: revisionLabel(finding.reusedFromRevisionId) })}</p>}
                        {finding.checkedAt && <p className="mt-2 text-sm text-muted">{intl.formatMessage({ id: "views.factCheckedAt" }, { dateTime: formatCheckedAt(finding.checkedAt) })}</p>}
                        <h3 className="mt-4 font-editor text-lg">{finding.claim}</h3>
                        <p className="mt-3">{finding.rationale}</p>
                        <p className="mt-2 text-sm text-muted">{intl.formatMessage({ id: "views.uncertainty" }, { value: finding.uncertainty })}</p>
                        <div className="mt-4 space-y-2">
                            {finding.sources.map(
                                (source) => (
                                    <a
                                        className="block px-3 py-1.5 text-sm text-brand underline"
                                        key={source.url}
                                        href={source.url}
                                        title={source.url}
                                        target="_blank"
                                        rel="noreferrer">
                                        <strong>{source.title}</strong>
                                        <span className="ml-2 text-muted">{source.quality}{source.publishedAt ? ` · ${source.publishedAt}` : ""}</span>
                                    </a>
                                )
                            )}
                        </div>
                    </article>;
                }
            )}
            </div>
        </div>
    </div>;
}


function FactCheckWarnings({ factCheck, stale, historical }: Pick<FactCheckData, "stale" | "historical"> & { factCheck: FactCheck }) {
    const intl = useIntl();
    return <>
        {stale && <Banner className="mt-4" tone="warning"><span>{intl.formatMessage({ id: "views.factCheckStale" })}</span></Banner>}
        {factCheck.incomplete && <Banner className="mt-4" tone="warning"><span>{intl.formatMessage({ id: "views.factCheckIncomplete" })}</span></Banner>}
        {!stale && historical && <Banner className="mt-4" tone="warning"><span>{intl.formatMessage({ id: "views.factCheckHistorical" })}</span></Banner>}
        {factCheck.findings.some((finding) => finding.checkedAt || finding.sources.some((source) => source.publishedAt)) && <p className="mt-2 text-xs text-muted">{intl.formatMessage({ id: "views.factEvidenceFreshness" })}</p>}
    </>;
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
