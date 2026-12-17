export type AssistantInstructionErrorCode =
    | "missing_directory"
    | "missing_asset"
    | "invalid_registration"
    | "invalid_variables"
    | "invalid_composition";


export class AssistantInstructionError extends Error {
    constructor(readonly code: AssistantInstructionErrorCode) {
        super("assistant_instruction_unavailable");
        this.name = "AssistantInstructionError";
    }
}
