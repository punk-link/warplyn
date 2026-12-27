import type { EditorialOperation } from "@skladno/shared";
import type { EditorialSkillGuidance as SkillGuidance } from "../contracts/editorial-skill-guidance.js";


export interface EditorialServiceRequest {
    styleContext?: { profile: import("@skladno/shared").StyleProfile; articleRules: string };
    requestId: string;
    articleContext: {
        articleId: string;
        targetArticleCharacterLimit?: number;
        targetLanguage?: string;
        content?: string;
        selection?: boolean;
        selectionContext?: import("../../capabilities/contracts/selection-context.js").SelectionContext;
        surroundingCharacterCount?: number;
    };
    editorial: {
        operation: EditorialOperation;
        authorContext: string;
        editorNoteGuidance?: string;
        skillId?: string;
        skill?: SkillGuidance;
        reviewMode?: "typography";
    };
    factChecking?: {
        skipClaim?: (claim: string) => boolean;
        correctionSelection?: { expectedRevisionId: string; occurrenceIds: string[] };
    };
}
