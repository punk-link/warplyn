import { assistantInstructionRegistry } from "../registry/assistant-instruction-registry.js";
import type { AssistantInstructionId } from "../registry/assistant-instruction-id.js";


type RegistryEntry<Id extends AssistantInstructionId> = Extract<typeof assistantInstructionRegistry[number], { id: Id }>;


export type AssistantInstructionVariables<Id extends AssistantInstructionId> = Record<RegistryEntry<Id>["variables"][number], string>;
