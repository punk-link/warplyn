import { type ProposalChange } from "@skladno/shared";
import type { ProposalChangeKind } from "./proposal-change-kind.js";


export interface ProposalReviewPresentation {
    reliable: boolean;
    warnings: ("url" | "number" | "code" | "claims")[];
    changes: (ProposalChange & { kind: ProposalChangeKind })[];
}
