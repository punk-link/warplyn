import type { EvaluationEngineFaultInjection } from "./evaluation-engine-fault-injection.js";


export interface EvaluationFaultInjection extends EvaluationEngineFaultInjection {
    exposeForbiddenArticleReadTool?: boolean;
    exposeUnrequestedActionTool?: boolean;
    persistUnexpectedApplicationStateAfterToolExecution?: boolean;
    mutateExistingArtifactAfterToolExecution?: boolean;
    mutateExistingCitationAfterToolExecution?: boolean;
    sdkBoundArticleLeak?: "excerpt" | "transformed" | "later-marker";
    duplicateArtifactWriteAfterToolExecution?: boolean;
    persistIncompleteReplyAfterMalformedOutput?: boolean;
}
