import { APPLICATION_ERROR, HTTP_STATUS } from "@skladno/shared";
import { ApplicationServiceError } from "../../errors/application-service-error.js";
import { AssistantEditError } from "../errors/assistant-edit-error.js";
import type { AssistantCapabilityLoop } from "../capabilities/execution/assistant-capability-loop.js";
import type { AssistantCompletionService } from "./services/assistant-completion-service.js";
import type { PreparedAssistantRequest } from "../requests/preparation/prepared-assistant-request.js";
import type { CompletionEvent } from "./completion-event.js";


export function persistAssistantCompletion(
    completion: AssistantCompletionService,
    capabilityLoop: AssistantCapabilityLoop,
    request: PreparedAssistantRequest,
    event: CompletionEvent,
    createdSkill: ReturnType<AssistantCapabilityLoop["commitPendingSkill"]>,
): ReturnType<AssistantCompletionService["persist"]> {
    try {
        return completion.persist(request, event);
    } catch (error) {
        rollbackCreatedSkill(capabilityLoop, createdSkill);
        capabilityLoop.finishPendingSkillBestEffort(request.requestId);
        throw mapAssistantCompletionError(error);
    }
}


function rollbackCreatedSkill(
    capabilityLoop: AssistantCapabilityLoop,
    createdSkill: ReturnType<AssistantCapabilityLoop["commitPendingSkill"]>,
): void {
    if (createdSkill)
        capabilityLoop.rollbackCreatedSkill(createdSkill);
}


function mapAssistantCompletionError(error: unknown): unknown {
    if (!(error instanceof AssistantEditError))
        return error;

    const errorCode = error.kind === "conflict" ? APPLICATION_ERROR.ASSISTANT_EDIT_CONFLICT : APPLICATION_ERROR.ASSISTANT_EDIT_INVALID;
    const status = error.kind === "conflict" ? HTTP_STATUS.CONFLICT : HTTP_STATUS.BAD_REQUEST;

    return new ApplicationServiceError(errorCode, status);
}
