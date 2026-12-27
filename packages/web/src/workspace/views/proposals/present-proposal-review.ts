import { applyProposalChanges, type TextProposal } from "@skladno/shared";
import type { ProposalChangeKind } from "./contracts/proposal-change-kind.js";
import type { ProposalReviewPresentation } from "./contracts/proposal-review-presentation.js";


export function presentProposalReview(review: TextProposal): ProposalReviewPresentation {
    const changes = review.changes.map(
        (change) => ({
            ...change,
            kind: change.baseLines.length === 0 ? "addition" : change.proposalLines.length === 0 ? "removal" : "replacement" as ProposalChangeKind,
        })
    );
    const ordered = changes.every((change, index) => index === 0 || changes[index - 1]!.baseEnd <= change.baseStart);
    const reliable = ordered &&
        new Set(changes.map((change) => change.id)).size === changes.length &&
        applyProposalChanges(review, new Set(changes.map((change) => change.id))) === review.proposedContent;
    const changed = changes.flatMap((change) => [...change.baseLines, ...change.proposalLines]).join("\n");
    const warnings: ProposalReviewPresentation["warnings"] = [];

    const urlPattern = /https?:\/\/|\bwww\./i;
    if (urlPattern.test(changed))
        warnings.push("url");

    const numberPattern = /\b\d+(?:[.,]\d+)?\b/;
    if (numberPattern.test(changed))
        warnings.push("number");

    const punctuationPattern = /`{1,3}/;
    if (punctuationPattern.test(changed))
        warnings.push("code");

    if (changes.length > 0)
        warnings.push("claims");

    return { reliable, warnings, changes };
}


export type { ProposalChangeKind } from "./contracts/proposal-change-kind.js";
export type { ProposalDecision } from "./contracts/proposal-decision.js";
export type { ProposalReviewPresentation } from "./contracts/proposal-review-presentation.js";
