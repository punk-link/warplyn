import type { EditorialOperation } from "@skladno/shared";


export function isProposalOperation(operation: EditorialOperation) {
    return operation === "thesis_to_narrative" || operation === "flow_revision" || operation === "style_review";
}
