import { useEffect, useRef, useState } from "react";
import { useIntl } from "react-intl";
import { useViewPreference } from "../state/useViewPreference.js";
import { type TextProposal } from "@skladno/shared";
import { Button, EmptyState, Status } from "../../ui/primitives.js";
import { presentProposalReview, type ProposalDecision } from "./proposal-review-presentation.js";
import { AssistantIcon } from "../../ui/icons.js";
import { ProposalChangeSupport } from "./ProposalChangeSupport.js";
import { ProposalChangeDiff } from "./ProposalChangeDiff.js";
import { ProposalFallbackDiff, ProposalWarnings } from "./ProposalReviewDetails.js";
import { ProposalReviewHeader } from "./ProposalReviewHeader.js";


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
    const { review, accepted = false, stale, decisions, summaries, summaryState, warningsDismissed, showProposalDiffStripes = false } = data;
    const { setDecision, markAllAccepted, resetAllDecisions, applyDecisions, rejectAll, dismissProposal,
        dismissWarnings, openWrite, openAssistant } = actions;
    const intl = useIntl();
    const cards = useRef<(HTMLElement | null)[]>([]);
    const reviewRegion = useRef<HTMLDivElement>(null);
    useEffect(
        () => {
            reviewRegion.current?.focus({ preventScroll: true });
        },
        []
    );
    const [displayMode, setDisplayMode] = useViewPreference<"side-by-side" | "stacked">("proposal.layout", "side-by-side", ["side-by-side", "stacked"]);
    const [highlightChanges, setHighlightChanges] = useViewPreference("proposal.highlight-changes", false, [false, true]);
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


    if (!review)
        return <EmptyState title={intl.formatMessage({ id: "views.proposalEmptyTitle" })}>{intl.formatMessage({ id: "views.proposalEmpty" })}</EmptyState>;

    const presentation = presentProposalReview(review);
    const counts = presentation.changes.reduce((result, change) => ({ ...result, [decisions[change.id] ?? "pending"]: result[decisions[change.id] ?? "pending"] + 1 }), { pending: 0, accepted: 0, rejected: 0 });
    const acceptanceBlocked = accepted || stale || data.edits.submitting || data.generating === true ||
        (!presentation.reliable && counts.accepted > 0 && counts.accepted !== presentation.changes.length);
    const allResolved = counts.pending === 0 && presentation.changes.length > 0;

    return <div
        ref={reviewRegion}
        tabIndex={-1}
        role="region"
        data-focus-area-native-tab
        aria-label={intl.formatMessage({ id: stale ? "views.earlierSuggestion" : "views.proposalReview" })}
        className="flex min-h-0 flex-1 flex-col">
        <ProposalReviewHeader
            presentation={presentation}
            counts={counts}
            stale={stale}
            displayMode={displayMode}
            setDisplayMode={setDisplayMode}
            highlightChanges={highlightChanges}
            setHighlightChanges={setHighlightChanges}
            autoScroll={autoScroll}
            setAutoScroll={setAutoScroll}
            rejectAll={rejectAll}
            markAllAccepted={markAllAccepted}
            resetAllDecisions={resetAllDecisions}
            applyDecisions={applyDecisions}
            acceptanceBlocked={acceptanceBlocked}
            bulkBlocked={accepted || stale || data.edits.submitting || data.generating === true}
            allResolved={allResolved}
            moveChange={moveChange}
            openWrite={openWrite}
            openAssistant={openAssistant}
            dismissProposal={dismissProposal} />
        <div className={("min-h-0 flex-1 overflow-y-auto [scrollbar-color:var(--color-border-strong)_transparent] [scrollbar-width:thin] [&::-webkit-scrollbar]:w-2 " +
            "[&::-webkit-scrollbar-button]:hidden [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-border-strong")}>
            <div className="mx-auto w-full max-w-6xl p-4 pb-5">
                {accepted && <Status className="mb-4" label={intl.formatMessage({ id: "views.proposalAccepted" })} tone="success" />}
                {!stale && <ProposalWarnings warnings={presentation.warnings} dismissed={warningsDismissed} dismiss={dismissWarnings} />}
                <ProposalFallbackDiff
                    review={review}
                    reliable={presentation.reliable}
                    stale={stale}
                    displayMode={displayMode}
                    highlight={highlightChanges}
                    stripes={showProposalDiffStripes} />
                {presentation.changes.length === 0
                    ? (
                        <EmptyState title={intl.formatMessage({ id: "views.proposalNoChanges" })} />
                    )
                    : presentation.reliable && !stale && (
                        <div className="mt-3 space-y-3">{presentation.changes.map(
                            (change, index) => {
                                const decision = decisions[change.id] ?? "pending";
                                const proposed = data.edits.replacements[change.id] ?? change.proposalLines.join("\n");
                                const edited = proposed !== change.proposalLines.join("\n");
                                const decisionStyles = {
                                    accepted: "border-success bg-success-soft",
                                    rejected: "border-danger bg-danger-soft",
                                    pending: "border-border bg-surface-raised"
                                };
                                const decisionClasses = decisionStyles[decision];

                                return (
                                    <article
                                        key={change.id}
                                        ref={(element) => {
                                            cards.current[index] = element;
                                        }}
                                        tabIndex={-1}
                                        className={`rounded-panel border p-3 ${decisionClasses}`}
                                    >
                                        <div className="flex flex-wrap items-center justify-between gap-3">
                                            <div>
                                                <h3 className="text-sm font-semibold">
                                                    {intl.formatMessage(
                                                        { id: `views.changeType.${change.kind}` as never },
                                                        { index: index + 1, total: presentation.changes.length, separator: " · " },
                                                    )}
                                                </h3>
                                                <p className="mt-1 text-xs text-muted">
                                                    {intl.formatMessage({ id: `views.decision.${decision}` as never })}
                                                </p>
                                            </div>
                                            <div className="flex gap-2">
                                                <Button
                                                    variant="secondary"
                                                    state={decision === "rejected" ? "error" : "default"}
                                                    disabled={acceptanceBlocked || !presentation.reliable}
                                                    onClick={() => {
                                                        setDecision(change.id, "rejected");
                                                        if (autoScroll)
                                                            moveToNextChange(index);
                                                    }}
                                                >
                                                    {intl.formatMessage({ id: "views.rejectChange" })}
                                                </Button>
                                                <Button
                                                    variant="secondary"
                                                    state={decision === "accepted" ? "success" : "default"}
                                                    disabled={acceptanceBlocked || !presentation.reliable}
                                                    onClick={() => {
                                                        setDecision(change.id, "accepted");
                                                        if (autoScroll)
                                                            moveToNextChange(index);
                                                    }}
                                                >
                                                    {intl.formatMessage({ id: "views.acceptChange" })}
                                                </Button>
                                            </div>
                                        </div>
                                        <div className="mt-4 flex min-h-9 items-start gap-2 border-y border-border py-3 text-sm" aria-live="polite">
                                            <AssistantIcon className="mt-0.5 size-4 shrink-0 text-brand" />
                                            <ProposalChangeSupport
                                                edited={edited}
                                                typography={data.typography}
                                                changeId={change.id}
                                                summary={summaries?.[change.id]}
                                                loading={summaryState === "loading"} />
                                        </div>
                                        <div className="mt-4">
                                            <ProposalChangeDiff
                                                decision={decision}
                                                original={change.baseLines.join("\n")}
                                                proposed={proposed}
                                                layout={displayMode === "side-by-side" ? "columns" : "stacked"}
                                                highlight={highlightChanges}
                                                stripes={showProposalDiffStripes}
                                                editing={{
                                                    index: index + 1,
                                                    disabled: acceptanceBlocked,
                                                    setText: (text) => actions.setReplacement(change.id, text)
                                                }}
                                            />
                                        </div>
                                    </article>
                                );
                            }
                        )}
                        </div>
                    )
                }
            </div>
        </div>
    </div>;
}
