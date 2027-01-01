import { assistantInstructionDefinitions } from "./assistant-instruction-definitions.js";
import { editorialInstructionDefinitions } from "./editorial-instruction-definitions.js";
import { factCheckInstructionDefinitions } from "./fact-check-instruction-definitions.js";
import { supportingInstructionDefinitions } from "./supporting-instruction-definitions.js";
import type { InstructionAssetDefinition } from "./instruction-asset-definition.js";


export { type AssistantInstructionToolId } from "./assistant-instruction-tool-id.js";


export const assistantInstructionRegistry = [
    ...assistantInstructionDefinitions,
    ...editorialInstructionDefinitions,
    ...factCheckInstructionDefinitions,
    ...supportingInstructionDefinitions,
] as const satisfies readonly InstructionAssetDefinition[];
