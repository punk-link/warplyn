import { tone } from "../fact-check-status-tone.js";
import { FACT_CHECK_STATUS, type FactCheckFinding } from "@skladno/shared";

import { useIntl } from "react-intl";

import { ChevronRightIcon } from "../../../../ui/icons.js";
import { Button, IconButton, Status } from "../../../../ui/primitives.js";
import { FactCheckActions } from "./FactCheckRunSelector.js";

import type { Ref } from "react";


export function FactCheckFindingCard(
    { finding, position, actions, view, cardRef }: {
        finding: FactCheckFinding;
        position: { index: number; total: number };
        actions: Pick<FactCheckActions, "resolve" | "proposeCorrections"> & { moveFinding: (direction: -1 | 1, index: number) => void };
        view: { stale: boolean; revisionLabel: (id: string) => string; formatCheckedAt: (date: string) => string };
        cardRef: Ref<HTMLElement>;
    }
) {
    const intl = useIntl();
    const { revisionLabel, formatCheckedAt } = view;
    return <article className="scroll-mt-4 rounded-panel border border-border bg-surface-raised p-3" tabIndex={-1} ref={cardRef}>
        <FindingReviewActions
            finding={finding}
            position={position}
            actions={actions}
            stale={view.stale} />
        {finding.reusedFromRevisionId && (
            <p className="mt-2 text-sm text-muted">
                {intl.formatMessage({ id: "views.factEvidenceReused" }, { revision: revisionLabel(finding.reusedFromRevisionId) })}
            </p>
        )}
        {finding.checkedAt && (
            <p className="mt-2 text-sm text-muted">
                {intl.formatMessage({ id: "views.factCheckedAt" }, { dateTime: formatCheckedAt(finding.checkedAt) })}
            </p>
        )}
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
                        rel="noreferrer"
                    >
                        <strong>{source.title}</strong>
                        <span className="ml-2 text-muted">
                            {source.quality}
                            {source.publishedAt ? ` · ${source.publishedAt}` : ""}
                        </span>
                    </a>
                )
            )}
        </div>
    </article>;
}


function FindingReviewActions(
    {
        finding,
        position,
        actions,
        stale,
    }: Pick<Parameters<typeof FactCheckFindingCard>[0], "finding" | "position" | "actions"> & { stale: boolean }
) {
    const intl = useIntl();
    const { index } = position;
    const { resolve, proposeCorrections, moveFinding } = actions;
    const getResolutionMessage = (resolution: NonNullable<FactCheckFinding["resolution"]>) =>
        intl.formatMessage({ id: `views.factResolution.${resolution}` as never });

    return <div className="flex flex-wrap items-start justify-between gap-3">
        <Status compact label={intl.formatMessage({ id: `views.factStatus.${finding.status}` })} tone={tone[finding.status]}>
            {finding.importance && <span className="ml-2">{intl.formatMessage({ id: "views.factImportance" }, { importance: finding.importance })}</span>}
            {finding.resolution && <span className="ml-2">{getResolutionMessage(finding.resolution)}</span>}
        </Status>
        <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
            {position.total > 1 && (
                <FindingNavigation index={index} moveFinding={moveFinding} />
            )}
            {!finding.resolution &&
                            !stale &&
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
    </div>;
}


function FindingNavigation({ index, moveFinding }: { index: number; moveFinding: (direction: -1 | 1, index: number) => void }) {
    const intl = useIntl();

    return <nav className="flex gap-1" aria-label={intl.formatMessage({ id: "views.findingNavigation" })}>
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
    </nav>;
}
