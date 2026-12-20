import { APPLICATION_ERROR, HTTP_STATUS } from "@skladno/shared";
import { ApplicationServiceError } from "../../errors/application-service-error.js";
import { AssistantEditError } from "../assistant-store.js";
import type { AssistantCapabilityLoop } from "../capabilities/assistant-capability-loop.js";
import type { AssistantCompletionService } from "./assistant-completion-service.js";
import type { PreparedAssistantRequest } from "../requests/prepared-assistant-request.js";
import type { CompletionEvent } from "./completion-event.js";


export function persistAssistantCompletion(
    completion: AssistantCompletionService, capabilityLoop: AssistantCapabilityLoop,
    request: PreparedAssistantRequest, event: CompletionEvent,
    createdSkill: ReturnType<AssistantCapabilityLoop["commitPendingSkill"]>,
): ReturnType<AssistantCompletionService["persist"]> {
    try {
        return completion.persist(request, event);
    } catch (error) {
        if (createdSkill)
            capabilityLoop.rollbackCreatedSkill(createdSkill);

        capabilityLoop.finishPendingSkillBestEffort(request.requestId);
        if (error instanceof AssistantEditError) {
            const conflict = error.kind === "conflict";
            throw new ApplicationServiceError(
                conflict ? APPLICATION_ERROR.ASSISTANT_EDIT_CONFLICT : APPLICATION_ERROR.ASSISTANT_EDIT_INVALID,
                conflict ? HTTP_STATUS.CONFLICT : HTTP_STATUS.BAD_REQUEST,
            );
        }

        throw error;
    }
}
