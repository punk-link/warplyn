import { APPLICATION_ERROR, defaultSkillExecution } from "@skladno/shared";
import { ApplicationServiceError } from "../../../errors/application-service-error.js";
import type { AssistantActionIntentVerifier } from "../../agent/ports/assistant-action-intent-verifier.js";
import type { PreparedAssistantRequest } from "../../requests/preparation/prepared-assistant-request.js";
import type { ConversationHistory } from "../../requests/conversation-history.js";
import type { EditorialCapabilityDefinition } from "../definitions/editorial-capability-definition.js";
import { getSkillCapabilities } from "../../../skills/contracts/index.js";


export async function authorizeAssistantCapability(
    verifier: AssistantActionIntentVerifier | undefined,
    request: PreparedAssistantRequest,
    capability: string,
    input: Readonly<Record<string, string>>,
    signal: AbortSignal,
    history: ConversationHistory,
    identity?: { skillId: string; name: string },
): Promise<void> {
    signal.throwIfAborted();
    if (isExplicitSkillCapability(request, capability, input))
        return;

    const authorized = await verifier?.verifyCapability?.(request.authorMessage, capability, input, signal, history, identity);
    signal.throwIfAborted();
    if (authorized !== true)
        throw new ApplicationServiceError(APPLICATION_ERROR.INVALID_REQUEST, 400);
}


function isExplicitSkillCapability(request: PreparedAssistantRequest, capability: string, input: Readonly<Record<string, string>>): boolean {
    const skill = request.resolvedSkill;
    if (!request.explicitSkillId || !skill || request.explicitSkillId !== skill.reference.id)
        return false;

    const execution = skill.execution ?? defaultSkillExecution;
    if (execution.capability === "manage_skills")
        return false;

    if (capability === "inspect_article" || capability === "read_selection")
        return true;

    if (capability.startsWith("inspect_") && getSkillCapabilities(skill, request.scope.kind).includes(capability))
        return true;

    if (execution.capability !== capability)
        return false;

    if (execution.capability === "generate_proposal")
        return execution.operation === input.operation;

    return capability !== "translate" || Boolean(request.targetLanguage && request.targetLanguage === input.targetLanguage);
}


export function validateAssistantCapabilityScope(request: PreparedAssistantRequest, definition: EditorialCapabilityDefinition): void {
    if (request.scope.kind === "selection" && (definition.execution !== "artifact" || !definition.selectionCompatible))
        throw new ApplicationServiceError(APPLICATION_ERROR.INVALID_REQUEST, 400);
}
