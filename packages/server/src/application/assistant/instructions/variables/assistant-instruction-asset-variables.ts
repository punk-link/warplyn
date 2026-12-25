import type { AssistantInstructionId } from "../registry/assistant-instruction-id.js";
import type { AssistantInstructionVariables } from "./assistant-instruction-variables.js";


export type AssistantInstructionAssetVariables = {
    [Id in AssistantInstructionId]?: AssistantInstructionVariables<Id>;
};
