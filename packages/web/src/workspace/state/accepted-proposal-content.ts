import { applyProposalChanges, REVISION_PROVENANCE_KIND, type TextProposal } from "@skladno/shared";
import { type ProposalBase } from "./editorial-proposal-helpers.js";


export function acceptanceProvenance(base: ProposalBase, ids: ReadonlySet<string>, whole: boolean, replacements: Record<string, string>) {
    return {
        kind: REVISION_PROVENANCE_KIND.ACCEPTED_PROPOSAL,
        baseRevisionId: base.revisionId,
        ...(base.editorialArtifactId ? { editorialArtifactId: base.editorialArtifactId } : {}),
        ...(whole ? { wholeProposal: true } : { acceptedChangeIds: [...ids] }),
        ...(Object.keys(replacements).length ? { proposalReplacements: replacements } : {}),
    };
}


export function acceptedProposalContent(
    base: ProposalBase,
    review: TextProposal,
    ids: ReadonlySet<string>,
    whole: boolean,
    acceptWhole: boolean,
    edited: boolean
): string {
    if (base.correctedFindingIds?.length && !edited) {
        const selected = acceptWhole ? new Set(review.changes.map((change) => change.id)) : ids;
        return applyProposalChanges(review, selected, true);
    }

    return whole ? review.proposedContent : applyProposalChanges(review, ids);
}
