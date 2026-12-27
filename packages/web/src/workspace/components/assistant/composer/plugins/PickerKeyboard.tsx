import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { COMMAND_PRIORITY_HIGH, KEY_ARROW_DOWN_COMMAND, KEY_ARROW_UP_COMMAND, KEY_ENTER_COMMAND, KEY_ESCAPE_COMMAND, KEY_TAB_COMMAND } from "lexical";
import { useEffect } from "react";

import type { AssistantSkillPickerControls } from "../contracts/assistant-skill-picker-controls.js";


export function PickerKeyboard(
    {
        quickActionsOpen,
        availableSkills,
        activeSkillIndex,
        setQuickActionsOpen,
        selectSkill,
        focusQuickAction,
    }: AssistantSkillPickerControls
) {
    const [editor] = useLexicalComposerContext();
    useEffect(
        () => editor.registerCommand(
            KEY_ARROW_DOWN_COMMAND,
            (event) => {
                if (!quickActionsOpen)
                    return false;

                event.preventDefault();
                focusQuickAction(activeSkillIndex + 1);

                return true;
            },
            COMMAND_PRIORITY_HIGH
        ),
        [activeSkillIndex, editor, focusQuickAction, quickActionsOpen]
    );
    useEffect(
        () => editor.registerCommand(
            KEY_ARROW_UP_COMMAND,
            (event) => {
                if (!quickActionsOpen)
                    return false;

                event.preventDefault();
                focusQuickAction(activeSkillIndex - 1);

                return true;
            },
            COMMAND_PRIORITY_HIGH
        ),
        [activeSkillIndex, editor, focusQuickAction, quickActionsOpen]
    );
    useEffect(
        () =>
            editor.registerCommand(
                KEY_ENTER_COMMAND,
                (event) => selectActiveSkill({ event, quickActionsOpen, availableSkills, activeSkillIndex, selectSkill }),
                COMMAND_PRIORITY_HIGH,
            ),
        [activeSkillIndex, availableSkills, editor, quickActionsOpen, selectSkill],
    );
    useEffect(
        () =>
            editor.registerCommand(
                KEY_TAB_COMMAND,
                (event) => selectActiveSkill({ event, quickActionsOpen, availableSkills, activeSkillIndex, selectSkill }),
                COMMAND_PRIORITY_HIGH,
            ),
        [activeSkillIndex, availableSkills, editor, quickActionsOpen, selectSkill],
    );
    useEffect(
        () => editor.registerCommand(
            KEY_ESCAPE_COMMAND,
            (event) => {
                if (!quickActionsOpen)
                    return false;

                event.preventDefault();
                setQuickActionsOpen(false);

                return true;
            },
            COMMAND_PRIORITY_HIGH
        ),
        [editor, quickActionsOpen, setQuickActionsOpen]
    );

    return null;
}


function selectActiveSkill(
    {
        event,
        quickActionsOpen,
        availableSkills,
        activeSkillIndex,
        selectSkill,
    }: Pick<AssistantSkillPickerControls, "quickActionsOpen" | "availableSkills" | "activeSkillIndex" | "selectSkill"> & {
        event: KeyboardEvent | null;
    }
) {
    const skill = availableSkills[activeSkillIndex];
    if (!quickActionsOpen || !skill)
        return false;

    event?.preventDefault();
    selectSkill(skill, event?.ctrlKey);

    return true;
}
