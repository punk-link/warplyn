import { type AssistantComposerSkill } from "./AssistantSkillTagNode.js";


export interface AssistantComposerValue {
    guidance: string;
    selectedSkill?: AssistantComposerSkill;
    skillOffset: number;
    caretOffset: number;
}
