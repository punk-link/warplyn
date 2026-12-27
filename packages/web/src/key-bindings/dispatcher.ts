import {
    areKeyBindingsEqual,
    keyBindingCommands,
    normalizeKeyBinding,
    resolveKeyBindings,
    type KeyBindingCommandId,
    type KeyBindingOverrides,
    type KeyBindingScope,
} from "@skladno/shared";
import type { KeyBindingEvent } from "./contracts/key-binding-event.js";
import type { KeyBindingHandler } from "./contracts/key-binding-handler.js";


function isEditableTarget(target: EventTarget | null): boolean {
    if (!(target instanceof HTMLElement))
        return false;

    return target.isContentEditable || target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement;
}


export function getEventKeyBinding(event: Pick<KeyBindingEvent, "key" | "code" | "ctrlKey" | "metaKey" | "shiftKey" | "altKey">) {
    let key = event.key;
    const latinLetterPattern = /^[a-z]$/i;
    const physicalLetterKeyPattern = /^Key[A-Z]$/;
    if (key.length === 1 && !latinLetterPattern.test(key) && physicalLetterKeyPattern.test(event.code ?? ""))
        key = event.code!.slice(3).toLowerCase();

    return normalizeKeyBinding({ primary: event.ctrlKey || event.metaKey, shift: event.shiftKey, alt: event.altKey, key });
}


export class KeyBindingDispatcher {
    private overrides: KeyBindingOverrides = {};


    private readonly handlers = new Map<KeyBindingCommandId, KeyBindingHandler>();


    setOverrides(overrides: KeyBindingOverrides): void {
        this.overrides = overrides;
    }


    register(commandId: KeyBindingCommandId, handler: KeyBindingHandler): () => void {
        this.handlers.set(commandId, handler);
        return () => {
            if (this.handlers.get(commandId) === handler)
                this.handlers.delete(commandId);
        };
    }


    dispatch(event: KeyBindingEvent, scope: KeyBindingScope = "application"): boolean {
        if (event.repeat || event.isComposing)
            return false;

        const binding = getEventKeyBinding(event);
        if (!binding)
            return false;

        const resolved = resolveKeyBindings(this.overrides);
        const matches = (candidate: typeof keyBindingCommands[number]) => {
            const candidateBinding = resolved[candidate.id];
            return candidateBinding != null && areKeyBindingsEqual(candidateBinding, binding);
        };
        let command = keyBindingCommands.find((candidate) => candidate.scope === scope && matches(candidate));

        if (!command && scope !== "application")
            command = keyBindingCommands.find((candidate) => candidate.scope === "application" && matches(candidate));

        if (!command || (isEditableTarget(event.target) && !command.allowInEditable))
            return false;

        const handler = this.handlers.get(command.id);
        if (!handler)
            return false;

        event.preventDefault();
        handler();

        return true;
    }
}


export type { KeyBindingEvent } from "./contracts/key-binding-event.js";
export type { KeyBindingHandler } from "./contracts/key-binding-handler.js";
