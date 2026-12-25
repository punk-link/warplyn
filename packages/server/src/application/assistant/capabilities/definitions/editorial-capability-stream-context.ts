import type { EditorialOperation } from "@skladno/shared";
import type { SkillGuidance } from "../../../skills/contracts/index.js";

import type { EditorialCapabilityContext } from "./editorial-capability-context.js";
import type { EditorialCapabilityId } from "./editorial-capability-id.js";


export interface EditorialCapabilityStreamContext {
    styleContext?: { profile: import("@skladno/shared").StyleProfile; articleRules: string };
    capability: Extract<EditorialCapabilityId, "generate_proposal" | "generate_finding_corrections" | "fact_check" | "style_review" | "translate">;
    context: EditorialCapabilityContext;
    requestId: string;
    editorial: {
        authorContext: string;
        editorNoteGuidance?: string;
        skillId?: string;
        skill?: SkillGuidance;
        operation?: Extract<EditorialOperation, "thesis_to_narrative" | "flow_revision">;
    };
    article: {
        targetArticleCharacterLimit?: number;
        targetLanguage?: string;
        content?: string;
        selection?: boolean;
        selectionContext?: import("../../../capabilities/contracts/selection-context.js").SelectionContext;
        surroundingCharacterCount?: number;
    };
    factChecking?: { skipClaim?: (claim: string) => boolean; findingIds?: string };
}
