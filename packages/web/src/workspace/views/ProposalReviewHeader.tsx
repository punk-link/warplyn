import { useIntl } from "react-intl";
import { Button, IconButton } from "../../ui/primitives.js";
import { ChevronRightIcon, HighlightChangesIcon, Icon, SideBySideIcon, StackedDiffIcon } from "../../ui/icons.js";
import { presentProposalReview } from "./proposal-review-presentation.js";
import { ProposalDecisionMenu } from "./ProposalDecisionMenu.js";


export function ProposalReviewHeader(
    { presentation, counts, stale, displayMode, setDisplayMode, highlightChanges, setHighlightChanges,
        autoScroll, setAutoScroll, rejectAll, markAllAccepted, resetAllDecisions, applyDecisions, acceptanceBlocked, bulkBlocked, allResolved,
        moveChange, openWrite, openAssistant, dismissProposal }: {
        presentation: ReturnType<typeof presentProposalReview>;
        counts: { pending: number; accepted: number; rejected: number };
        stale: boolean;
        displayMode: "side-by-side" | "stacked";
        setDisplayMode: (mode: "side-by-side" | "stacked") => void;
        highlightChanges: boolean;
        setHighlightChanges: (update: (current: boolean) => boolean) => void;
        autoScroll: boolean;
        setAutoScroll: (enabled: boolean) => void;
        rejectAll: () => void;
        markAllAccepted: () => void;
        resetAllDecisions: () => void;
        applyDecisions: () => Promise<void>;
        acceptanceBlocked: boolean;
        bulkBlocked: boolean;
        allResolved: boolean;
        moveChange: (direction: -1 | 1) => void;
        openWrite: () => void;
        openAssistant: () => void;
        dismissProposal: () => void;
    }
) {
    const intl = useIntl();
    const disabled = bulkBlocked || presentation.changes.length === 0;
    return <header className="shrink-0 border-b border-border bg-canvas">
        <div className="mx-auto w-full max-w-6xl px-4 py-3">
            <div className="flex flex-col gap-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex min-w-0 items-start gap-2">
                        <IconButton
                            variant="quiet"
                            label={intl.formatMessage({ id: "views.continueWriting" })}
                            title={intl.formatMessage({ id: "views.continueWriting" })}
                            onClick={openWrite}>
                            <ChevronRightIcon className="size-4 rotate-180" />
                        </IconButton>
                        <div>
                            <h2 className="text-base font-semibold">
                                {intl.formatMessage({ id: stale ? "views.earlierSuggestion" : "views.proposalReview" })}
                            </h2>
                            <p className="mt-1 text-xs text-muted">{stale || !presentation.reliable
                                ? intl.formatMessage({ id: "views.proposalWhole" }, { changes: presentation.changes.length, separator: " · " })
                                : intl.formatMessage(
                                    { id: "views.proposalCounts" },
                                    {
                                        total: presentation.changes.length,
                                        pending: counts.pending,
                                        accepted: counts.accepted,
                                        rejected: counts.rejected,
                                        separator: " · "
                                    }
                                )}
                            </p>
                        </div>
                    </div>
                    {!stale && (
                        <Button variant="quiet" disabled={bulkBlocked} onClick={dismissProposal}>
                            {intl.formatMessage({ id: "views.dismissProposal" })}
                        </Button>
                    )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    {presentation.changes.length > 0 && (
                        <div className="flex items-center gap-1" aria-label={intl.formatMessage({ id: "views.proposalDisplayMode" })}>
                            <IconButton
                                variant="quiet"
                                label={intl.formatMessage({ id: "views.proposalSideBySide" })}
                                title={intl.formatMessage({ id: "views.proposalSideBySide" })}
                                aria-pressed={displayMode === "side-by-side"}
                                onClick={() => setDisplayMode("side-by-side")}><SideBySideIcon />
                            </IconButton>
                            <IconButton
                                variant="quiet"
                                label={intl.formatMessage({ id: "views.proposalStacked" })}
                                title={intl.formatMessage({ id: "views.proposalStacked" })}
                                aria-pressed={displayMode === "stacked"}
                                onClick={() => setDisplayMode("stacked")}><StackedDiffIcon />
                            </IconButton>
                            <IconButton
                                variant="quiet"
                                label={intl.formatMessage({ id: "views.proposalHighlight" })}
                                title={intl.formatMessage({ id: "views.proposalHighlight" })}
                                aria-pressed={highlightChanges}
                                onClick={() => setHighlightChanges((current) => !current)}><HighlightChangesIcon />
                            </IconButton>
                        </div>
                    )}
                    {!stale && presentation.changes.length > 1 && (
                        <nav className="flex gap-2" aria-label={intl.formatMessage({ id: "views.changeNavigation" })}>
                            <IconButton
                                variant="quiet"
                                label={intl.formatMessage({ id: "views.previousChange" })}
                                title={intl.formatMessage({ id: "views.previousChange" })}
                                onClick={() => moveChange(-1)}><ChevronRightIcon className="size-4 rotate-180" />
                            </IconButton>
                            <IconButton
                                variant="quiet"
                                label={intl.formatMessage({ id: "views.nextChange" })}
                                title={intl.formatMessage({ id: "views.nextChange" })}
                                onClick={() => moveChange(1)}><ChevronRightIcon className="size-4" />
                            </IconButton>
                            <IconButton
                                variant="quiet"
                                className="aria-pressed:bg-brand-soft aria-pressed:text-brand"
                                label={intl.formatMessage({ id: "views.autoScrollNextChange" })}
                                title={intl.formatMessage({ id: "views.autoScrollNextChange" })}
                                aria-pressed={autoScroll}
                                onClick={() => setAutoScroll(!autoScroll)}>
                                <Icon width="16" height="16" strokeWidth="1.8"><path d="m5 5 6 7-6 7m5-14 6 7-6 7" /></Icon>
                            </IconButton>
                        </nav>
                    )}
                    <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
                        {stale ? <Button variant="secondary" onClick={openAssistant}>{intl.formatMessage({ id: "views.updateSuggestion" })}</Button> : <>
                            <ProposalDecisionMenu
                                disabled={disabled}
                                markAllAccepted={markAllAccepted}
                                rejectAll={rejectAll}
                                resetAllDecisions={resetAllDecisions} />
                            <Button disabled={acceptanceBlocked || !allResolved} onClick={() => void applyDecisions()}>
                                {intl.formatMessage({ id: "views.applyProposal" })}
                            </Button>
                        </>}
                    </div>
                </div>
            </div>
            {stale && <p className="mt-2 text-xs text-muted">{intl.formatMessage({ id: "views.earlierSuggestionHelp" })}</p>}
        </div>
    </header>;
}
