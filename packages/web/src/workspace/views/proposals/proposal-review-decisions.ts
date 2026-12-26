export interface ProposalReviewDecisions {
    rejectAll: () => void;
    markAllAccepted: () => void;
    resetAllDecisions: () => void;
    applyDecisions: () => Promise<void>;
    acceptanceBlocked: boolean;
    bulkBlocked: boolean;
    allResolved: boolean;
    dismissProposal: () => void;
}

