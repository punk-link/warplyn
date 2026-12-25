import { editorialOperationSkillMap } from "@skladno/shared";
import { createEditorialMessages as createMessages } from "../../application/editorial/contracts/prompt.js";
import { createSkillGuidance, type AssistantSkillSource } from "../../application/skills/contracts/index.js";
import { builtInSkillSource } from "../skills/built-in/built-in-skill-source.js";
import { AssistantInstructionSource } from "./assistant-instruction-source.js";


/** Resolve Workspace defaults before crossing the Editorial boundary. */
export function createEditorialMessages(
    input: Parameters<typeof createMessages>[0],
    source: AssistantSkillSource = builtInSkillSource,
    instructionSource = new AssistantInstructionSource(),
) {
    if (input.skill)
        return createMessages(input, instructionSource);

    const skillId = input.skillId ?? editorialOperationSkillMap[input.operation];
    const summary = source.summaries().find((skill) => skill.reference.id === skillId);
    const skill = createSkillGuidance(summary ? source.load(summary.reference) : undefined);

    return createMessages({ ...input, skill }, instructionSource);
}
