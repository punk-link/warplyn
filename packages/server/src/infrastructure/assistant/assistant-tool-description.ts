import { AssistantInstructionSource } from "../instructions/assistant-instruction-source.js";

const toolInstructionIds = {
    "get_author_skill": "assistant.tool.get-author-skill",
    "list_author_skill_revisions": "assistant.tool.list-author-skill-revisions",
    "read_author_skill_revision": "assistant.tool.read-author-skill-revision",
    "create_author_skill": "assistant.tool.create-author-skill",
    "update_author_skill": "assistant.tool.update-author-skill",
    "restore_author_skill": "assistant.tool.restore-author-skill",
    "delete_author_skill": "assistant.tool.delete-author-skill",
    "read_selection": "assistant.tool.read-selection",
    "find_capabilities": "assistant.tool.find-capabilities",
    "load_skill": "assistant.tool.load-skill",
    "generate_alternatives": "assistant.tool.generate-alternatives"
} as const;


export function renderAssistantToolDescription(capability: string, fallback: string): string {
    if (!(capability in toolInstructionIds))
        return fallback;

    const id = toolInstructionIds[capability as keyof typeof toolInstructionIds];
    return new AssistantInstructionSource().render(id, {}).text;
}
