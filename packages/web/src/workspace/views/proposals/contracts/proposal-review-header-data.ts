import type { presentProposalReview } from "../present-proposal-review.js";


export interface ProposalReviewHeaderData {
    presentation: ReturnType<typeof presentProposalReview>;
    counts: { pending: number; accepted: number; rejected: number };
    stale: boolean;
}

