import { assistantInstructionDefinitions } from "./assistant-instruction-definitions.js";
import { editorialInstructionDefinitions } from "./editorial-instruction-definitions.js";
import { factCheckInstructionDefinitions } from "./fact-check-instruction-definitions.js";
import { supportingInstructionDefinitions } from "./supporting-instruction-definitions.js";


export { type AssistantInstructionToolId } from "./assistant-instruction-tool-id.js";


export const assistantInstructionRegistry = [
    ...assistantInstructionDefinitions,
    ...editorialInstructionDefinitions,
    ...factCheckInstructionDefinitions,
    ...supportingInstructionDefinitions,
] as const;


export type AssistantInstructionId = typeof assistantInstructionRegistry[number]["id"];


type RegistryEntry<Id extends AssistantInstructionId> = Extract<typeof assistantInstructionRegistry[number], { id: Id }>;


export type AssistantInstructionVariables<Id extends AssistantInstructionId> = Record<RegistryEntry<Id>["variables"][number], string>;
