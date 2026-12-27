import type { EditorialOperation, FactCheckFinding, StyleProfile } from "@skladno/shared";
import type { EditorialSkillGuidance as SkillGuidance } from "../../contracts/editorial-skill-guidance.js";


export interface EditorialEngineRequest {
    operation: EditorialOperation;
    article: string;
    articleTitle?: string;
    authorContext: string;
    articleSelection?: boolean;
    selectionContext?: import("../../../capabilities/contracts/selection-context.js").SelectionContext;
    skillId?: string;
    skill?: SkillGuidance;
    surroundingArticleCharacterCount?: number;
    styleProfile?: StyleProfile;
    articleStyleRules?: string;
    targetArticleCharacterLimit?: number;
    previousResponseId?: string;
    targetLanguage?: string;
    reusableFactFindings?: FactCheckFinding[];
    skipFactCheckClaim?: (claim: string) => boolean;
}
