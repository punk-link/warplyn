import { EDITORIAL_CAPABILITY } from "../capabilities/catalog/editorial-capability-catalog.js";
import type { PreparedAssistantRequest } from "../requests/preparation/prepared-assistant-request.js";
import type { CompletionEvent } from "./completion-event.js";


export function createCompletionArtifactMetadata(request: PreparedAssistantRequest, event: CompletionEvent, content: string) {
    return {
        requestId: request.requestId,
        ...(request.resolvedSkillId ? { resolvedSkillId: request.resolvedSkillId } : {}),
        capability: request.execution.completedCapability,
        ...(request.explicitSkillId ? { skillSource: "explicit" } : {}),
        createAuthorGuidance: request.authorMessage,
        scope: request.scope,
        responseId: event.responseId,
        proposal: content,
        ...(event.styleReview ? { styleReview: event.styleReview, baseContent: request.article.content } : {}),
        ...(request.execution.completedCapability === EDITORIAL_CAPABILITY.STYLE_REVIEW
            ? { styleProfile: event.styleReview?.profileSnapshot, articleStyleRules: event.styleReview?.articleRules?.join("\n") }
            : {}
        ),
        translation: event.translation
    };
}

