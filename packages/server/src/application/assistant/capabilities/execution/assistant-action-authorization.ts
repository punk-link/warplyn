import { APPLICATION_ERROR, defaultSkillExecution, type AssistantAuthorizedAction } from "@skladno/shared";
import { failure, success, type ApplicationResult } from "../../../errors/application-result.js";
import type { AssistantAgentResolver } from "../../agent/ports/assistant-agent-resolver.js";
import type { PreparedAssistantRequest } from "../../requests/preparation/prepared-assistant-request.js";
import type { EditorialCapabilityDefinition } from "../definitions/editorial-capability-definition.js";
import type { ConversationHistory } from "../../requests/conversation-history.js";


export async function authorizeAssistantAction(
    engines: Pick<AssistantAgentResolver, "resolveAssistantActionIntentVerifier">,
    request: PreparedAssistantRequest,
    action: AssistantAuthorizedAction,
    input: Readonly<Record<string, string>>,
    signal: AbortSignal,
    history: ConversationHistory = [],
): Promise<ApplicationResult<void>> {
    const verifier = engines.resolveAssistantActionIntentVerifier?.();
    if (!verifier || !await verifier.verifyCapability?.(request.authorMessage, action, {}, signal, history))
        return failure(APPLICATION_ERROR.INVALID_REQUEST);

    signal.throwIfAborted();
    if (!await verifier.verify(request.authorMessage, action, input, signal, history))
        return failure(APPLICATION_ERROR.INVALID_REQUEST);

    signal.throwIfAborted();

    return success(undefined);
}


export function validateArtifactCapability(
    request: PreparedAssistantRequest,
    definition: EditorialCapabilityDefinition,
    input: Readonly<Record<string, string>>,
): ApplicationResult<void> {
    const execution = request.resolvedSkill?.execution ?? defaultSkillExecution;
    if (request.resolvedSkill && (execution.capability !== definition.id ||
        (execution.capability === "generate_proposal" && execution.operation !== input.operation)))
        return failure(APPLICATION_ERROR.INVALID_REQUEST);

    return success(undefined);
}
