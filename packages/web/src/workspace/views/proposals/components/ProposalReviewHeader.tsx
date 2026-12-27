import { useIntl } from "react-intl";
import { ChevronRightIcon, HighlightChangesIcon, Icon, SideBySideIcon, StackedDiffIcon } from "../../../../ui/icons.js";
import { Button, IconButton } from "../../../../ui/primitives.js";
import { ProposalDecisionMenu } from "./ProposalDecisionMenu.js";
import type { ProposalReviewHeaderData } from "../contracts/proposal-review-header-data.js";
import type { ProposalDisplayOptions } from "../contracts/proposal-display-options.js";
import type { ProposalReviewNavigation } from "../contracts/proposal-review-navigation.js";
import type { ProposalReviewDecisions } from "../contracts/proposal-review-decisions.js";


export function ProposalReviewHeader(
    {
        review,
        display,
        navigation,
        decisions,
    }: {
        review: ProposalReviewHeaderData;
        display: ProposalDisplayOptions;
        navigation: ProposalReviewNavigation;
        decisions: ProposalReviewDecisions;
    }
) {
    const intl = useIntl();
    return <header className="shrink-0 border-b border-border bg-canvas">
        <div className="mx-auto w-full max-w-6xl px-4 py-3">
            <div className="flex flex-col gap-3">
                <ProposalReviewHeading review={review} navigation={navigation} decisions={decisions} />
                <ProposalReviewControls
                    review={review}
                    display={display}
                    navigation={navigation}
                    decisions={decisions} />
            </div>
            {review.stale && <p className="mt-2 text-xs text-muted">{intl.formatMessage({ id: "views.earlierSuggestionHelp" })}</p>}
        </div>
    </header>;
}


function ProposalReviewControls({ review, display, navigation, decisions }: Parameters<typeof ProposalReviewHeader>[0]) {
    const disabled = decisions.bulkBlocked || review.presentation.changes.length === 0;
    return <div className="flex flex-wrap items-center gap-2">
        {review.presentation.changes.length > 0 && <ProposalDisplayControls {...display} />}
        {!review.stale && review.presentation.changes.length > 1 && (
            <ProposalChangeNavigation
                moveChange={navigation.moveChange}
                autoScroll={navigation.autoScroll}
                setAutoScroll={navigation.setAutoScroll} />
        )}
        <ProposalBulkActions
            stale={review.stale}
            openAssistant={navigation.openAssistant}
            disabled={disabled}
            decisions={decisions} />
    </div>;
}


function ProposalReviewHeading({ review, navigation, decisions }: Pick<Parameters<typeof ProposalReviewHeader>[0], "review" | "navigation" | "decisions">) {
    const { stale } = review;
    const { openWrite } = navigation;
    const { dismissProposal, bulkBlocked } = decisions;
    const intl = useIntl();

    return (
        <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="flex min-w-0 items-start gap-2">
                <IconButton
                    variant="quiet"
                    label={intl.formatMessage({ id: "views.continueWriting" })}
                    title={intl.formatMessage({ id: "views.continueWriting" })}
                    onClick={openWrite}
                >
                    <ChevronRightIcon className="size-4 rotate-180" />
                </IconButton>
                <div>
                    <h2 className="text-base font-semibold">
                        {intl.formatMessage({ id: stale ? "views.earlierSuggestion" : "views.proposalReview" })}
                    </h2>
                    <ProposalReviewCounts review={review} />
                </div>
            </div>
            {!stale && (
                <Button variant="quiet" disabled={bulkBlocked} onClick={dismissProposal}>
                    {intl.formatMessage({ id: "views.dismissProposal" })}
                </Button>
            )}
        </div>
    );
}


function ProposalReviewCounts({ review }: { review: ProposalReviewHeaderData }) {
    const intl = useIntl();
    const { presentation, counts, stale } = review;
    return <p className="mt-1 text-xs text-muted">
        {stale || !presentation.reliable
            ? intl.formatMessage(
                { id: "views.proposalWhole" },
                { changes: presentation.changes.length, separator: " · " },
            )
            : intl.formatMessage(
                { id: "views.proposalCounts" },
                {
                    total: presentation.changes.length,
                    pending: counts.pending,
                    accepted: counts.accepted,
                    rejected: counts.rejected,
                    separator: " · ",
                },
            )}
    </p>;
}


function ProposalDisplayControls(
    {
        displayMode,
        setDisplayMode,
        highlightChanges,
        setHighlightChanges,
    }: ProposalDisplayOptions
) {
    const intl = useIntl();

    return (
        <div className="flex items-center gap-1" aria-label={intl.formatMessage({ id: "views.proposalDisplayMode" })}>
            <IconButton
                variant="quiet"
                label={intl.formatMessage({ id: "views.proposalSideBySide" })}
                title={intl.formatMessage({ id: "views.proposalSideBySide" })}
                aria-pressed={displayMode === "side-by-side"}
                onClick={() => setDisplayMode("side-by-side")}
            >
                <SideBySideIcon />
            </IconButton>
            <IconButton
                variant="quiet"
                label={intl.formatMessage({ id: "views.proposalStacked" })}
                title={intl.formatMessage({ id: "views.proposalStacked" })}
                aria-pressed={displayMode === "stacked"}
                onClick={() => setDisplayMode("stacked")}
            >
                <StackedDiffIcon />
            </IconButton>
            <IconButton
                variant="quiet"
                label={intl.formatMessage({ id: "views.proposalHighlight" })}
                title={intl.formatMessage({ id: "views.proposalHighlight" })}
                aria-pressed={highlightChanges}
                onClick={() => setHighlightChanges((current) => !current)}
            >
                <HighlightChangesIcon />
            </IconButton>
        </div>
    );
}


function ProposalChangeNavigation(
    {
        moveChange,
        autoScroll,
        setAutoScroll,
    }: Pick<ProposalReviewNavigation, "moveChange" | "autoScroll" | "setAutoScroll">
) {
    const intl = useIntl();

    return (
        <nav className="flex gap-2" aria-label={intl.formatMessage({ id: "views.changeNavigation" })}>
            <IconButton
                variant="quiet"
                label={intl.formatMessage({ id: "views.previousChange" })}
                title={intl.formatMessage({ id: "views.previousChange" })}
                onClick={() => moveChange(-1)}
            >
                <ChevronRightIcon className="size-4 rotate-180" />
            </IconButton>
            <IconButton
                variant="quiet"
                label={intl.formatMessage({ id: "views.nextChange" })}
                title={intl.formatMessage({ id: "views.nextChange" })}
                onClick={() => moveChange(1)}
            >
                <ChevronRightIcon className="size-4" />
            </IconButton>
            <IconButton
                variant="quiet"
                className="aria-pressed:bg-brand-soft aria-pressed:text-brand"
                label={intl.formatMessage({ id: "views.autoScrollNextChange" })}
                title={intl.formatMessage({ id: "views.autoScrollNextChange" })}
                aria-pressed={autoScroll}
                onClick={() => setAutoScroll(!autoScroll)}
            >
                <Icon width="16" height="16" strokeWidth="1.8">
                    <path d="m5 5 6 7-6 7m5-14 6 7-6 7" />
                </Icon>
            </IconButton>
        </nav>
    );
}


function ProposalBulkActions(
    {
        stale,
        openAssistant,
        disabled,
        decisions,
    }: {
        stale: boolean;
        openAssistant: () => void;
        disabled: boolean;
        decisions: ProposalReviewDecisions;
    }
) {
    const { markAllAccepted, rejectAll, resetAllDecisions, acceptanceBlocked, allResolved, applyDecisions } = decisions;
    const intl = useIntl();

    return (
        <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
            {stale ? (
                <Button variant="secondary" onClick={openAssistant}>
                    {intl.formatMessage({ id: "views.updateSuggestion" })}
                </Button>
            ) : (
                <>
                    <ProposalDecisionMenu
                        disabled={disabled}
                        markAllAccepted={markAllAccepted}
                        rejectAll={rejectAll}
                        resetAllDecisions={resetAllDecisions}
                    />
                    <Button disabled={acceptanceBlocked || !allResolved} onClick={() => void applyDecisions()}>
                        {intl.formatMessage({ id: "views.applyProposal" })}
                    </Button>
                </>
            )}
        </div>
    );
}
