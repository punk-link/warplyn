import { type AssistantComposerSkill } from "./assistant-composer-skill.js";


export interface AssistantSkillPickerControls {
    quickActionsOpen: boolean;
    availableSkills: readonly AssistantComposerSkill[];
    activeSkillIndex: number;
    setQuickActionsOpen: (value: boolean | ((current: boolean) => boolean)) => void;
    selectSkill: (skill: AssistantComposerSkill, immediate?: boolean) => void;
    focusQuickAction: (index: number) => void;
}
