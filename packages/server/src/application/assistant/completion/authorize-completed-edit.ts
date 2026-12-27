import { APPLICATION_ERROR } from "@skladno/shared";
import { failure, success, type ApplicationResult } from "../../errors/application-result.js";
import type { AssistantArtifactPolicy } from "./ports/assistant-artifact-policy.js";
import type { AssistantCapabilityLoop } from "../capabilities/execution/assistant-capability-loop.js";
import { getAssistantArticleExcerpt } from "../requests/execution/assistant-engine-request.js";
import type { PreparedAssistantRequest } from "../requests/preparation/prepared-assistant-request.js";
import { getEditCandidate } from "./services/assistant-completion-service.js";
import type { CompletionEvent } from "./completion-event.js";


export async function authorizeCompletedEdit(
    request: PreparedAssistantRequest,
    event: CompletionEvent,
    signal: AbortSignal,
    capabilities: Pick<AssistantCapabilityLoop, "qualifiesReplacement">,
    policy: AssistantArtifactPolicy,
): Promise<ApplicationResult<void>> {
    policy.validateProposalResult(
        getAssistantArticleExcerpt(request),
        event.text,
        request.resolvedSkill?.execution,
        request.article.title,
        request.execution.completedCapability
    );
    if (request.execution.completedCapability !== "generate_proposal" || policy.requiresProposalReview(request.resolvedSkill?.execution))
        return success(undefined);

    request.editCandidateAuthorized = await capabilities.qualifiesReplacement(request, event.text, signal);
    if (request.editMode !== "direct")
        return success(undefined);

    if (!getEditCandidate(request, event, policy))
        return failure(APPLICATION_ERROR.ASSISTANT_EDIT_INVALID);

    request.directEditAuthorized = true;

    return success(undefined);
}
