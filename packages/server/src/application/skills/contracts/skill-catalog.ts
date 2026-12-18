import type { AssistantSkillReference, AssistantSkillSummary } from "@skladno/shared";
import type { AssistantSkillPackage } from "../assistant-skill-package.js";


export interface SkillCatalog {
    discover(): AssistantSkillSummary[];
    load(references: readonly AssistantSkillReference[]): AssistantSkillPackage[];
}
