import type { TypographyReview } from "@skladno/shared";
import type { Ref } from "react";
import { useIntl } from "react-intl";
import { AssistantIcon } from "../../../../ui/icons.js";
import { Button } from "../../../../ui/primitives.js";
import type { ProposalDecision, ProposalReviewPresentation } from "../present-proposal-review.js";
import { ProposalChangeDiff } from "./ProposalChangeDiff.js";
import { ProposalChangeSupport } from "./ProposalChangeSupport.js";


interface ChangeReviewState {
    decision: ProposalDecision;
    replacement?: string;
    typography?: TypographyReview;
    summary?: string;
    summaryLoading: boolean;
    disabled: boolean;
}


export function ProposalReviewChange(
    { change, position, state, display, decide, setReplacement, cardRef }: {
        change: ProposalReviewPresentation["changes"][number];
        position: { index: number; total: number };
        state: ChangeReviewState;
        display: { mode: "side-by-side" | "stacked"; highlight: boolean; stripes: boolean };
        decide: (decision: ProposalDecision) => void;
        setReplacement: (text: string) => void;
        cardRef: Ref<HTMLElement>;
    }
) {
    const proposed = state.replacement ?? change.proposalLines.join("\n");
    const edited = proposed !== change.proposalLines.join("\n");
    const decisionStyles = {
        accepted: "border-success bg-success-soft",
        rejected: "border-danger bg-danger-soft",
        pending: "border-border bg-surface-raised"
    };

    return <article ref={cardRef} tabIndex={-1} className={`rounded-panel border p-3 ${decisionStyles[state.decision]}`}>
        <ChangeReviewHeading
            kind={change.kind}
            position={position}
            decision={state.decision}
            disabled={state.disabled}
            decide={decide} />
        <div className="mt-4 flex min-h-9 items-start gap-2 border-y border-border py-3 text-sm" aria-live="polite">
            <AssistantIcon className="mt-0.5 size-4 shrink-0 text-brand" />
            <ProposalChangeSupport
                edited={edited}
                typography={state.typography}
                changeId={change.id}
                summary={state.summary}
                loading={state.summaryLoading} />
        </div>
        <div className="mt-4">
            <ProposalChangeDiff
                decision={state.decision}
                original={change.baseLines.join("\n")}
                proposed={proposed}
                layout={display.mode === "side-by-side" ? "columns" : "stacked"}
                highlight={display.highlight}
                stripes={display.stripes}
                editing={{ index: position.index + 1, disabled: state.disabled, setText: setReplacement }} />
        </div>
    </article>;
}


function ChangeReviewHeading(
    { kind, position, decision, disabled, decide }: {
        kind: ProposalReviewPresentation["changes"][number]["kind"];
        position: { index: number; total: number };
        decision: ProposalDecision;
        disabled: boolean;
        decide: (decision: ProposalDecision) => void;
    }
) {
    const intl = useIntl();
    return <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
            <h3 className="text-sm font-semibold">
                {intl.formatMessage({ id: `views.changeType.${kind}` as never }, { index: position.index + 1, total: position.total, separator: " · " })}
            </h3>
            <p className="mt-1 text-xs text-muted">{intl.formatMessage({ id: `views.decision.${decision}` as never })}</p>
        </div>
        <div className="flex gap-2">
            <Button
                variant="secondary"
                state={decision === "rejected" ? "error" : "default"}
                disabled={disabled}
                onClick={() => decide("rejected")}>
                {intl.formatMessage({ id: "views.rejectChange" })}
            </Button>
            <Button
                variant="secondary"
                state={decision === "accepted" ? "success" : "default"}
                disabled={disabled}
                onClick={() => decide("accepted")}>
                {intl.formatMessage({ id: "views.acceptChange" })}
            </Button>
        </div>
    </div>;
}
