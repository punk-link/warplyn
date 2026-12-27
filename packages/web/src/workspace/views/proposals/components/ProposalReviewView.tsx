import { type TextProposal } from "@skladno/shared";
import { useEffect, useRef, useState } from "react";
import { useIntl } from "react-intl";

import { EmptyState, Status } from "../../../../ui/primitives.js";
import { useViewPreference } from "../../../state/preferences/hooks/useViewPreference.js";
import { presentProposalReview, type ProposalDecision } from "../present-proposal-review.js";
import { ProposalReviewChange } from "./ProposalReviewChange.js";

import { ProposalFallbackDiff, ProposalWarnings } from "./ProposalReviewDetails.js";
import { ProposalReviewHeader } from "./ProposalReviewHeader.js";
import type { ProposalReviewDecisions } from "../contracts/proposal-review-decisions.js";


interface ProposalReviewData {
    review: TextProposal | undefined;
    accepted?: boolean;
    stale: boolean;
    decisions: Record<string, ProposalDecision>;
    summaries?: Record<string, string>;
    summaryState?: "idle" | "loading" | "unavailable";
    warningsDismissed: boolean;
    typography?: import("@skladno/shared").TypographyReview;
    edits: { replacements: Readonly<Record<string, string>>; submitting: boolean };
    generating?: boolean;
    showProposalDiffStripes?: boolean;
}


interface ProposalReviewActions {
    setDecision: (id: string, decision: ProposalDecision) => void;
    setReplacement: (id: string, text: string) => void;
    markAllAccepted: () => void;
    resetAllDecisions: () => void;
    applyDecisions: () => Promise<void>;
    rejectAll: () => void;
    dismissProposal: () => void;
    dismissWarnings: () => void;
    openWrite: () => void;
    openAssistant: () => void;
}


export function ProposalReviewView({ data, actions }: { data: ProposalReviewData; actions: ProposalReviewActions }) {
    const { cards, autoScroll, setAutoScroll, moveChange, moveToNextChange } = useProposalChangeNavigation();
    const { review, stale } = data;
    const { openWrite, openAssistant } = actions;
    const intl = useIntl();

    const reviewRegion = useReviewRegionFocus();
    const [displayMode, setDisplayMode] = useViewPreference<"side-by-side" | "stacked">("proposal.layout", "side-by-side", ["side-by-side", "stacked"]);
    const [highlightChanges, setHighlightChanges] = useViewPreference("proposal.highlight-changes", false, [false, true]);


    if (!review)
        return <EmptyState title={intl.formatMessage({ id: "views.proposalEmptyTitle" })}>{intl.formatMessage({ id: "views.proposalEmpty" })}</EmptyState>;

    const presentation = presentProposalReview(review);
    const { counts, bulkBlocked, acceptanceBlocked, allResolved } = reviewAvailability(data, presentation);

    return <div
        ref={reviewRegion}
        tabIndex={-1}
        role="region"
        data-focus-area-native-tab
        aria-label={intl.formatMessage({ id: stale ? "views.earlierSuggestion" : "views.proposalReview" })}
        className="flex min-h-0 flex-1 flex-col">
        <ProposalReviewHeader
            review={{ presentation, counts, stale }}
            display={{ displayMode, setDisplayMode, highlightChanges, setHighlightChanges }}
            navigation={{ autoScroll, setAutoScroll, moveChange, openWrite, openAssistant }}
            decisions={createReviewDecisionControls(actions, { acceptanceBlocked, bulkBlocked, allResolved })} />
        <ProposalReviewContent
            data={{ ...data, review }}
            actions={actions}
            presentation={presentation}
            acceptanceBlocked={acceptanceBlocked}
            displayMode={displayMode}
            highlightChanges={highlightChanges}
            cards={cards}
            autoScroll={autoScroll}
            moveToNextChange={moveToNextChange} />
    </div>;
}


function createReviewDecisionControls(
    actions: ProposalReviewActions,
    availability: Pick<ProposalReviewDecisions, "acceptanceBlocked" | "bulkBlocked" | "allResolved">
): ProposalReviewDecisions {
    return {
        rejectAll: actions.rejectAll,
        markAllAccepted: actions.markAllAccepted,
        resetAllDecisions: actions.resetAllDecisions,
        applyDecisions: actions.applyDecisions,
        dismissProposal: actions.dismissProposal,
        ...availability,
    };
}


function useProposalChangeNavigation() {
    const cards = useRef<(HTMLElement | null)[]>([]);

    const [currentChange, setCurrentChange] = useState<number>();

    const [autoScroll, setAutoScroll] = useState(false);


    function moveChange(direction: -1 | 1) {
        const index = currentChange === undefined ? 0 : (currentChange + direction + cards.current.length) % cards.current.length;
        const card = cards.current[index];

        setCurrentChange(index);
        card?.scrollIntoView({ behavior: window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
        card?.focus({ preventScroll: true });
    }


    function moveToNextChange(index: number) {
        const nextIndex = (index + 1) % cards.current.length;
        const card = cards.current[nextIndex];

        setCurrentChange(nextIndex);
        card?.scrollIntoView({ behavior: window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
        card?.focus({ preventScroll: true });
    }


    return { cards, autoScroll, setAutoScroll, moveChange, moveToNextChange };
}


function ProposalReviewContent(
    {
        data,
        actions,
        presentation,
        acceptanceBlocked,
        displayMode,
        highlightChanges,
        cards,
        autoScroll,
        moveToNextChange,
    }: {
        data: ProposalReviewData & { review: TextProposal };
        actions: ProposalReviewActions;
        presentation: ReturnType<typeof presentProposalReview>;
        acceptanceBlocked: boolean;
        displayMode: "side-by-side" | "stacked";
        highlightChanges: boolean;
        cards: ReturnType<typeof useProposalChangeNavigation>["cards"];
        autoScroll: boolean;
        moveToNextChange: (index: number) => void;
    }
) {
    const intl = useIntl();
    const { review, accepted = false, stale, decisions, summaries, summaryState, warningsDismissed, showProposalDiffStripes = false } = data;
    const { dismissWarnings, setDecision } = actions;

    return (
        <div
            className={
                "min-h-0 flex-1 overflow-y-auto [scrollbar-color:var(--color-border-strong)_transparent] [scrollbar-width:thin] [&::-webkit-scrollbar]:w-2 " +
                "[&::-webkit-scrollbar-button]:hidden [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-border-strong"
            }
        >
            <div className="mx-auto w-full max-w-6xl p-4 pb-5">
                {accepted && <Status className="mb-4" label={intl.formatMessage({ id: "views.proposalAccepted" })} tone="success" />}
                {!stale && <ProposalWarnings warnings={presentation.warnings} dismissed={warningsDismissed} dismiss={dismissWarnings} />}
                <ProposalFallbackDiff
                    review={review}
                    reliable={presentation.reliable}
                    stale={stale}
                    displayMode={displayMode}
                    highlight={highlightChanges}
                    stripes={showProposalDiffStripes}
                />
                {presentation.changes.length === 0 ? (
                    <EmptyState title={intl.formatMessage({ id: "views.proposalNoChanges" })} />
                ) : (
                    presentation.reliable &&
                    !stale && (
                        <div className="mt-3 space-y-3">
                            {presentation.changes.map(
                                (change, index) => (
                                    <ProposalReviewChange
                                        key={change.id}
                                        change={change}
                                        position={{ index, total: presentation.changes.length }}
                                        state={{
                                            decision: decisions[change.id] ?? "pending",
                                            replacement: data.edits.replacements[change.id],
                                            typography: data.typography,
                                            summary: summaries?.[change.id],
                                            summaryLoading: summaryState === "loading",
                                            disabled: acceptanceBlocked || !presentation.reliable,
                                        }}
                                        display={{ mode: displayMode, highlight: highlightChanges, stripes: showProposalDiffStripes }}
                                        decide={(decision) => {
                                            setDecision(change.id, decision);
                                            if (autoScroll)
                                                moveToNextChange(index);
                                        }}
                                        setReplacement={(text) => actions.setReplacement(change.id, text)}
                                        cardRef={(element) => {
                                            cards.current[index] = element;
                                        }}
                                    />
                                )
                            )}
                        </div>
                    )
                )}
            </div>
        </div>
    );
}


function reviewAvailability(data: ProposalReviewData, presentation: ReturnType<typeof presentProposalReview>) {
    const { accepted = false, stale, decisions } = data;
    const counts = presentation.changes.reduce(
        (result, change) => ({ ...result, [decisions[change.id] ?? "pending"]: result[decisions[change.id] ?? "pending"] + 1 }),
        { pending: 0, accepted: 0, rejected: 0 },
    );
    const bulkBlocked = accepted || stale || data.edits.submitting || data.generating === true;
    const acceptanceBlocked = bulkBlocked ||
        (!presentation.reliable && counts.accepted > 0 && counts.accepted !== presentation.changes.length);
    const allResolved = counts.pending === 0 && presentation.changes.length > 0;

    return { counts, bulkBlocked, acceptanceBlocked, allResolved };
}


function useReviewRegionFocus() {
    const reviewRegion = useRef<HTMLDivElement>(null);
    useEffect(
        () => {
            reviewRegion.current?.focus({ preventScroll: true });
        },
        []
    );

    return reviewRegion;
}
