import type { AssistantStore } from "../../ports/assistant-store.js";
import type { PreparedAssistantRequest } from "./prepared-assistant-request.js";


export function initializeAssistantRequest(assistant: Pick<AssistantStore, "createRequest" | "resolveRequest">, request: PreparedAssistantRequest): void {
    assistant.createRequest(
        {
            id: request.requestId,
            articleId: request.articleId,
            authorMessage: request.authorMessage,
            scope: request.scope,
            explicitSkillId: request.explicitSkillId,
            skillOffset: request.skillOffset,
            targetLanguage: request.targetLanguage,
            retryOfRequestId: request.retryOfRequestId
        }
    );
    assistant.resolveRequest(
        request.requestId,
        request.resolvedSkillId,
        getSkillSource(request)
    );
}


function getSkillSource(request: PreparedAssistantRequest): "explicit" | "inferred" | undefined {
    if (request.explicitSkillId)
        return "explicit";

    if (request.resolvedSkillId)
        return "inferred";

    return undefined;
}

