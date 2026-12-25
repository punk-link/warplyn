import type { EditorialOperation } from "@skladno/shared";

import type { EditorialEngine } from "./editorial-engine.js";
import type { ProposalSummaryGenerator } from "../proposals/proposal-summary-generator.js";
import type { ArticleTitleGenerator } from "../metadata/article-title-generator.js";
import type { RevisionDescriptionGenerator } from "../metadata/revision-description-generator.js";


export interface EditorialEngineResolver {
    resolve(operation: EditorialOperation, assistantSkillId?: string): EditorialEngine | undefined;
    resolveProposalSummaryGenerator?(): ProposalSummaryGenerator | undefined;
    resolveArticleTitleGenerator?(): ArticleTitleGenerator | undefined;
    resolveRevisionDescriptionGenerator?(): RevisionDescriptionGenerator | undefined;
}
