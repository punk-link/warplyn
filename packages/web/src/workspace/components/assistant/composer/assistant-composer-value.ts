import { type AssistantComposerSkill } from "./assistant-composer-skill.js";


export interface AssistantComposerValue {
    guidance: string;
    selectedSkill?: AssistantComposerSkill;
    skillOffset: number;
    caretOffset: number;
}
