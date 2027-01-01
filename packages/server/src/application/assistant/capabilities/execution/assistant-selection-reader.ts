import type { PreparedAssistantRequest } from "../../requests/preparation/prepared-assistant-request.js";
import type { AssistantAgentTool } from "../../agent/assistant-agent-tool.js";
import { formatSelectionContext, getSelectionContext } from "../../../capabilities/contracts/selection-context.js";
import { getEditorNoteGuidance } from "../../../capabilities/contracts/editor-note-guidance.js";


export function createAssistantSelectionReader(
    request: Pick<PreparedAssistantRequest, "scope" | "resolvedSkill" | "article">,
    validate: (signal: AbortSignal) => unknown | Promise<unknown>,
): AssistantAgentTool[] {
    if (request.scope.kind !== "selection" || request.resolvedSkill?.execution?.capability === "manage_skills")
        return [];

    const scope = request.scope;
    return [
        {
            capability: "read_selection",
            description: "read_selection",
            input: "none",
            execute: async (_input, signal) => {
                signal.throwIfAborted();
                await validate(signal);
                signal.throwIfAborted();
                const authorGuidance = getEditorNoteGuidance(request.article.editorNotes ?? [], request.article.content, scope);

                return {
                    selectedSource: request.article.content.slice(scope.startOffset, scope.endOffset),
                    ...(authorGuidance ? { authorGuidance } : {}),
                    readOnlyContext: formatSelectionContext(getSelectionContext(request.article.content, scope.startOffset, scope.endOffset)),
                };
            },
        }
    ];
}
