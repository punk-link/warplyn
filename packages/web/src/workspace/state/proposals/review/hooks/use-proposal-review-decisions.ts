

import { getDesktopTelemetryClient } from "../../../../../application/desktop-client.js";

import { useNotifications } from "../../../../../notifications/NotificationProvider.js";
import { beginBestEffortTelemetryCapture, captureBestEffortTelemetry } from "../../../../telemetry.js";


import { ProposalActionsInput, ProposalDecision, ProposalSetters } from "../../contracts/proposal-actions-input.js";
import { saveProposalDecisions } from "../proposal-decision-storage.js";


export function useProposalReviewDecisions(
    {
        proposal: { base, review, accepted, stale, decisions },
        edits,
        intl,
    }: Pick<ProposalActionsInput, "proposal" | "edits" | "intl">,
    { setDecisions }: Pick<ProposalSetters, "setDecisions">,
    {
        accept,
        dismissProposal,
    }: { accept: (ids: ReadonlySet<string>, whole: boolean) => Promise<void>; dismissProposal: () => void },
    {
        telemetry,
        notifyError,
    }: {
        telemetry: ReturnType<typeof getDesktopTelemetryClient>;
        notifyError: ReturnType<typeof useNotifications>["notifyError"];
    },
) {
    const updateDecisions = (next: Record<string, ProposalDecision>) => {
        try {
            if (base)
                saveProposalDecisions(base, next);

            setDecisions(next);
        } catch (error) {
            notifyError(error, { fallbackMessage: intl.formatMessage({ id: "workspace.saveProposalReviewFailed" }) });
        }
    };
    const setDecision = (id: string, decision: ProposalDecision) => {
        if (!accepted && !stale && !edits.submitting)
            updateDecisions({ ...decisions, [id]: decision });
    };

    const markAllAccepted = () => {
        if (accepted || stale || edits.submitting)
            return;

        updateDecisions(Object.fromEntries((review?.changes ?? []).map((change) => [change.id, "accepted"])));
    };

    const resetAllDecisions = () => {
        if (!accepted && !stale && !edits.submitting)
            updateDecisions({});
    };

    const applyDecisions = async () => {
        if (!review || accepted || stale || edits.submitting || review.changes.length === 0 ||
            review.changes.some((change) => (decisions[change.id] ?? "pending") === "pending"))
            return;

        const ids = new Set(Object.entries(decisions).filter(([, decision]) => decision === "accepted").map(([id]) => id));
        if (ids.size === 0)
            return dismissProposal();

        return accept(ids, ids.size === review.changes.length);
    };

    const rejectAll = () => {
        if (accepted || stale || edits.submitting)
            return;

        updateDecisions(Object.fromEntries((review?.changes ?? []).map((change) => [change.id, "rejected"])));
        void beginBestEffortTelemetryCapture(telemetry).then(
            (generation) =>
                captureBestEffortTelemetry(telemetry, { kind: "proposal_reviewed", decision: "rejected" }, generation),
        );
    };

    return { setDecision, markAllAccepted, resetAllDecisions, applyDecisions, rejectAll };
}
