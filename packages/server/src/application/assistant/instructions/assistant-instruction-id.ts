import { assistantInstructionRegistry } from "./assistant-instruction-registry.js";


export type AssistantInstructionId = typeof assistantInstructionRegistry[number]["id"];
