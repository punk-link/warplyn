import type { AssistantSkillReference, SkillExecution } from "@skladno/shared";


/** Resolved writing guidance; it grants no execution authority. */
export interface EditorialSkillGuidance {
    reference: AssistantSkillReference;
    contentHash?: string;
    execution: SkillExecution;
    instructions: string;
}
