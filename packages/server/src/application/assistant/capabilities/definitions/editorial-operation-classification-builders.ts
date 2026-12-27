import type { EditorialCapabilityDefinition } from "./editorial-capability-definition.js";
import type { EditorialOperationClassification } from "./editorial-operation-classification.js";
import type { EditorialOperationClassificationKind } from "./editorial-operation-classification-kind.js";
import type { WorkspaceDestination } from "./workspace-destination.js";

export const callable = (
    id: string,
    kind: Extract<EditorialOperationClassificationKind, "callable-read" | "callable-action" | "callable-artifact">,
    capability: EditorialCapabilityClassificationId,
    outcome: string,
    aliases: readonly string[]
): EditorialOperationClassification => ({
    id,
    kind,
    capability,
    outcome,
    aliases
});

export const handoff = (
    id: string,
    destination: WorkspaceDestination,
    outcome: string,
    reason: string,
    aliases: readonly string[]
): EditorialOperationClassification => ({ id, kind: "workspace-handoff", destination, outcome, reason, aliases });

export const excluded = (id: string, outcome: string, reason: string, aliases: readonly string[]): EditorialOperationClassification => ({
    id,
    kind: "excluded",
    outcome,
    reason,
    aliases
});

type EditorialCapabilityClassificationId = EditorialCapabilityDefinition["id"];
