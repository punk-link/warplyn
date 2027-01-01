import type { SkillCatalog } from "../../../skills/contracts/index.js";
import type { AssistantActionIntentVerifier } from "../../agent/ports/assistant-action-intent-verifier.js";
import type { PreparedAssistantRequest } from "../../requests/preparation/prepared-assistant-request.js";
import type { ConversationHistory } from "../../requests/conversation-history.js";
import { authorizeAssistantCapability } from "./authorize-assistant-capability.js";


const targetedSkillTools = new Set(
    [
        "get_author_skill",
        "list_author_skill_revisions",
        "read_author_skill_revision",
        "update_author_skill",
        "restore_author_skill",
        "delete_author_skill",
    ]
);


export async function authorizeAssistantSkillTool(
    verifier: AssistantActionIntentVerifier | undefined,
    skills: Pick<SkillCatalog, "discover">,
    request: PreparedAssistantRequest,
    capability: string,
    input: Readonly<Record<string, string>>,
    signal: AbortSignal,
    history: ConversationHistory,
): Promise<void> {
    await authorizeAssistantCapability(verifier, request, capability, {}, signal, history);
    if (!targetedSkillTools.has(capability))
        return;

    const skill = skills.discover().find((candidate) => candidate.reference.id === input.skillId);
    const identity = skill ? { skillId: skill.reference.id, name: skill.name } : undefined;

    await authorizeAssistantCapability(verifier, request, capability, { skillId: input.skillId ?? "" }, signal, history, identity);
}
