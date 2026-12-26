import type { EditorialOperationClassification } from "./editorial-operation-classification.js";

export const typographyOperationClassifications: readonly EditorialOperationClassification[] = [
    {
        id: "typography.manage",
        kind: "workspace-handoff",
        destination: "style-profile",
        outcome: "Configure typography rules and rebuild their profile snapshot.",
        reason: "Typography rule editing belongs to the Style Profile View.",
        aliases: ["typography rules", "quotation marks", "spacing conventions"],
    },
    {
        id: "typography.check",
        kind: "workspace-handoff",
        destination: "style-profile",
        outcome: "Check mechanical typography locally without AI.",
        reason: "Use Check typography in the Style Profile View for the local-only operation.",
        aliases: ["check typography", "local typography"],
    },
];
