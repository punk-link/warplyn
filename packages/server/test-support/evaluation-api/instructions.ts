import { AssistantInstructionSource } from "#server/infrastructure/instructions/assistant-instruction-source";

export { formatSelectionContext } from "#server/application/capabilities/contracts/selection-context";


export function renderEvaluationSelectionPolicy(): string {
    return new AssistantInstructionSource().render("assistant.selection-context-policy", {}).text;
}
