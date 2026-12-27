import type { EditorialCapabilityId } from "../editorial-capability-id.js";
import type { EditorialCapabilityInput } from "../editorial-capability-input.js";
import type { EditorialOperationClassificationKind } from "../editorial-operation-classification-kind.js";
import type { WorkspaceDestination } from "../workspace-destination.js";


export interface EditorialCapabilityDiscoveryResult {
    operationId: string;
    classification: EditorialOperationClassificationKind;
    outcome: string;
    requiredInput?: EditorialCapabilityInput;
    capability?: EditorialCapabilityId;
    destination?: WorkspaceDestination;
    reason?: string;
}
