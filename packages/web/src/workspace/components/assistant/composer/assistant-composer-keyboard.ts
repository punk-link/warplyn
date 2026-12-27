import { type KeyboardEventHandler } from "react";
import { KEY_BINDING_COMMAND, areKeyBindingsEqual, resolveKeyBindings, type GeneralSettings, type KeyBindingOverrides } from "@skladno/shared";
import { getEventKeyBinding } from "../../../../key-bindings/dispatcher.js";
import type { AssistantComposerSkill } from "./contracts/assistant-composer-skill.js";


export function handleComposerKeyDown(
    event: Parameters<KeyboardEventHandler<HTMLDivElement>>[0],
    context: {
        quickActionsOpen: boolean;
        selectedPickerSkill: AssistantComposerSkill | undefined;
        selectSkill: (skill: AssistantComposerSkill, immediate?: boolean) => void;
        assistantSendMode: GeneralSettings["assistantSendMode"];
        shortcutOverrides: KeyBindingOverrides;
        send: () => void;
        activeSkillIndex: number;
        focusQuickAction: (index: number) => void;
        setQuickActionsOpen: (open: boolean) => void;
    }
) {
    if (handlePickerKeyDown(event, context))
        return;

    if (handleSendKeyDown(event, context))
        return;

    if (!context.quickActionsOpen)
        return;

    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        context.focusQuickAction(context.activeSkillIndex + (event.key === "ArrowDown" ? 1 : -1));
    } else if (event.key === "Escape") {
        event.preventDefault();
        context.setQuickActionsOpen(false);
    }
}


export function handlePickerKeyDown(event: Parameters<KeyboardEventHandler<HTMLDivElement>>[0], context: Parameters<typeof handleComposerKeyDown>[1]): boolean {
    if (!context.quickActionsOpen || (event.key !== "Enter" && event.key !== "Tab") || !context.selectedPickerSkill)
        return false;

    event.preventDefault();
    context.selectSkill(context.selectedPickerSkill, event.ctrlKey);

    return true;
}


export function handleSendKeyDown(event: Parameters<KeyboardEventHandler<HTMLDivElement>>[0], context: Parameters<typeof handleComposerKeyDown>[1]): boolean {
    if (event.key !== "Enter" || event.shiftKey || event.altKey)
        return false;

    const primary = event.ctrlKey || event.metaKey;
    const sendOnEnter = context.assistantSendMode === "enter" ? !primary : primary;
    const configuredBinding = Object.prototype.hasOwnProperty.call(context.shortcutOverrides, KEY_BINDING_COMMAND.SEND_EDITORIAL_REQUEST)
        ? resolveKeyBindings(context.shortcutOverrides)[KEY_BINDING_COMMAND.SEND_EDITORIAL_REQUEST]
        : undefined;
    const currentBinding = getEventKeyBinding(event);
    if (configuredBinding !== undefined && configuredBinding !== null && currentBinding !== undefined && areKeyBindingsEqual(configuredBinding, currentBinding))
        return true;

    event.stopPropagation();
    if (sendOnEnter) {
        event.preventDefault();
        context.send();
    }

    return true;
}
