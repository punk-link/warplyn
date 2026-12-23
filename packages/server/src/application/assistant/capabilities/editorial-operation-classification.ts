import type { EditorialCapabilityId } from "./editorial-capability-id.js";
import type { EditorialOperationClassificationKind } from "./editorial-operation-classification-kind.js";
import type { WorkspaceDestination } from "./workspace-destination.js";


export interface EditorialOperationClassification {
    id: string;
    kind: EditorialOperationClassificationKind;
    outcome: string;
    aliases: readonly string[];
    capability?: EditorialCapabilityId;
    destination?: WorkspaceDestination;
    reason?: string;
}
