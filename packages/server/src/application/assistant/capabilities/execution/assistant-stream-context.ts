import { getSelectionContext } from "../../../capabilities/contracts/selection-context.js";
import { getEditorNoteGuidance } from "../../../capabilities/contracts/editor-note-guidance.js";
import { createSkillGuidance } from "../../../skills/contracts/index.js";
import type { PreparedAssistantRequest } from "../../requests/preparation/prepared-assistant-request.js";
import type { EditorialCapabilityDefinition } from "../definitions/editorial-capability-definition.js";
import type { EditorialCapabilityStreamContext } from "../definitions/editorial-capability-stream-context.js";


export function createAssistantStreamContext(
    request: PreparedAssistantRequest,
    excerpt: string,
    authorContext: string,
    definition: EditorialCapabilityDefinition,
    input: Readonly<Record<string, string>>,
): EditorialCapabilityStreamContext {
    return {
        capability: definition.id as EditorialCapabilityStreamContext["capability"],
        context: createCapabilityContext(request),
        requestId: request.requestId,
        ...(request.article.styleContext ? { styleContext: request.article.styleContext } : {}),
        editorial: createEditorialContext(request, authorContext, input),
        article: createArticleContext(request, excerpt, input),
        ...createFactCheckingContext(request, input),
    };
}


function createCapabilityContext(request: PreparedAssistantRequest): EditorialCapabilityStreamContext["context"] {
    return { articleId: request.articleId, baseRevisionId: request.scope.baseRevisionId };
}


function createEditorialContext(
    request: PreparedAssistantRequest,
    authorContext: string,
    input: Readonly<Record<string, string>>,
): EditorialCapabilityStreamContext["editorial"] {
    const operation = input.operation as EditorialCapabilityStreamContext["editorial"]["operation"] | undefined;
    return {
        authorContext,
        editorNoteGuidance: getEditorNoteGuidance(request.article.editorNotes ?? [], request.article.content, request.scope),
        ...(request.resolvedSkillId ? { skillId: request.resolvedSkillId } : {}),
        skill: createSkillGuidance(request.resolvedSkill, request.loadedSkills),
        ...(operation ? { operation } : {}),
    };
}


function createArticleContext(
    request: PreparedAssistantRequest,
    excerpt: string,
    input: Readonly<Record<string, string>>,
): EditorialCapabilityStreamContext["article"] {
    const selectionContext = request.scope.kind === "selection"
        ? getSelectionContext(request.article.content, request.scope.startOffset, request.scope.endOffset)
        : undefined;
    return {
        ...(request.article.publishingCharacterLimit ? { targetArticleCharacterLimit: request.article.publishingCharacterLimit } : {}),
        ...(input.targetLanguage ? { targetLanguage: input.targetLanguage } : {}),
        ...(selectionContext ? {
            content: excerpt,
            selection: true,
            selectionContext,
            surroundingCharacterCount: request.article.content.length - excerpt.length,
        } : {}),
    };
}


function createFactCheckingContext(
    request: PreparedAssistantRequest,
    input: Readonly<Record<string, string>>,
): Pick<EditorialCapabilityStreamContext, "factChecking"> | Record<string, never> {
    const skipClaim = request.execution.skipFactCheckClaim;
    const findingIds = input.findingIds;
    if (!skipClaim && !findingIds)
        return {};

    return { factChecking: { ...(skipClaim ? { skipClaim } : {}), ...(findingIds ? { findingIds } : {}) } };
}
