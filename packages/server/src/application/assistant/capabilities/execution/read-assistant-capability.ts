import { APPLICATION_ERROR } from "@skladno/shared";
import { ApplicationServiceError } from "../../../errors/application-service-error.js";
import { getEditorNoteGuidance } from "../../../capabilities/contracts/editor-note-guidance.js";
import { EDITORIAL_CAPABILITY, type EditorialCapabilityCatalog } from "../catalog/editorial-capability-catalog.js";
import type { EditorialCapabilityDefinition } from "../definitions/editorial-capability-definition.js";
import type { PreparedAssistantRequest } from "../../requests/preparation/prepared-assistant-request.js";
import type { ReadCapability } from "../definitions/read-capability.js";


export function readAssistantCapability(
    capabilities: Pick<EditorialCapabilityCatalog, "read">,
    request: PreparedAssistantRequest,
    definition: EditorialCapabilityDefinition,
    input: Readonly<Record<string, string>>,
): unknown {
    const read = () => capabilities.read(
        {
            capability: definition.id as ReadCapability,
            context: { articleId: request.articleId, baseRevisionId: request.scope.baseRevisionId },
            input,
        }
    );
    try {
        return read();
    } catch (error) {
        const transient = error instanceof ApplicationServiceError && error.code === APPLICATION_ERROR.EDITORIAL_PROVIDER_FAILED;
        if (definition.retry !== "transient-read" || !transient)
            throw error;

        return read();
    }
}


export function addAssistantAuthorGuidance(
    request: PreparedAssistantRequest,
    definition: EditorialCapabilityDefinition,
    result: unknown,
): unknown {
    if (definition.id !== EDITORIAL_CAPABILITY.INSPECT_ARTICLE || typeof result !== "object" || result === null)
        return result;

    const authorGuidance = getEditorNoteGuidance(request.article.editorNotes ?? [], request.article.content, request.scope);
    return authorGuidance ? { ...result, authorGuidance } : result;
}
