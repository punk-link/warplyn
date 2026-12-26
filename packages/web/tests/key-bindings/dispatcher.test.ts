import { KEY_BINDING_COMMAND } from "@skladno/shared";
import { describe, expect, it, vi } from "vitest";
import { KeyBindingDispatcher } from "../../src/key-bindings/dispatcher.js";


function createKeyboardEvent(key: string, options: Partial<Parameters<KeyBindingDispatcher["dispatch"]>[0]> = {}) {
    return { key, ctrlKey: true, metaKey: false, shiftKey: false, altKey: false, repeat: false, isComposing: false, target: null, preventDefault: vi.fn(), ...options };
}


describe(
    "KeyBindingDispatcher",
    () => {
        it(
            "recognizes letter shortcuts on a non-Latin keyboard layout",
            () => {
                const dispatcher = new KeyBindingDispatcher();
                const article = vi.fn();
                const notes = vi.fn();
                dispatcher.register(KEY_BINDING_COMMAND.NEW_ARTICLE, article);
                dispatcher.register(KEY_BINDING_COMMAND.EDITOR_NOTES, notes);
                const event = { ...createKeyboardEvent("т"), code: "KeyN" };
                expect(dispatcher.dispatch(event)).toBe(true);
                expect(dispatcher.dispatch({ ...event, altKey: true })).toBe(true);
                expect(article).toHaveBeenCalledOnce();
                expect(notes).toHaveBeenCalledOnce();
            }
        );

        it(
            "opens Editor notes with Ctrl+Alt+N without taking New Article's shortcut",
            () => {
                const dispatcher = new KeyBindingDispatcher();
                const notes = vi.fn();
                const article = vi.fn();
                dispatcher.register(KEY_BINDING_COMMAND.EDITOR_NOTES, notes);
                dispatcher.register(KEY_BINDING_COMMAND.NEW_ARTICLE, article);
                expect(dispatcher.dispatch(createKeyboardEvent("n", { altKey: true }))).toBe(true);
                expect(notes).toHaveBeenCalledOnce();
                expect(article).not.toHaveBeenCalled();
                expect(dispatcher.dispatch(createKeyboardEvent("n"))).toBe(true);
                expect(article).toHaveBeenCalledOnce();
            }
        );

        it(
            "dispatches a registered command and prevents its browser default",
            () => {
                const dispatcher = new KeyBindingDispatcher();
                const handler = vi.fn();
                dispatcher.register(KEY_BINDING_COMMAND.SAVE_REVISION, handler);
                const keydown = createKeyboardEvent("s");

                expect(dispatcher.dispatch(keydown)).toBe(true);
                expect(handler).toHaveBeenCalledOnce();
                expect(keydown.preventDefault).toHaveBeenCalledOnce();
            }
        );

        it(
            "does not dispatch unmatched, composing, or repeated events",
            () => {
                const dispatcher = new KeyBindingDispatcher();
                const handler = vi.fn();
                dispatcher.register(KEY_BINDING_COMMAND.SAVE_REVISION, handler);

                expect(dispatcher.dispatch(createKeyboardEvent("x"))).toBe(false);
                expect(dispatcher.dispatch(createKeyboardEvent("s", { isComposing: true }))).toBe(false);
                expect(dispatcher.dispatch(createKeyboardEvent("s", { repeat: true }))).toBe(false);
                expect(handler).not.toHaveBeenCalled();
            }
        );

        it(
            "updates overrides and unregisters handlers",
            () => {
                const dispatcher = new KeyBindingDispatcher();
                const handler = vi.fn();
                const unregister = dispatcher.register(KEY_BINDING_COMMAND.SAVE_REVISION, handler);
                dispatcher.setOverrides({ [KEY_BINDING_COMMAND.SAVE_REVISION]: { primary: true, shift: false, alt: false, key: "k" } });

                expect(dispatcher.dispatch(createKeyboardEvent("s"))).toBe(false);
                expect(dispatcher.dispatch(createKeyboardEvent("k"))).toBe(true);
                unregister();
                expect(dispatcher.dispatch(createKeyboardEvent("k"))).toBe(false);
            }
        );

        it(
            "retains a newer handler when an older registration is cleaned up",
            () => {
                const dispatcher = new KeyBindingDispatcher();
                const oldHandler = vi.fn();
                const newHandler = vi.fn();
                const removeOld = dispatcher.register(KEY_BINDING_COMMAND.SAVE_REVISION, oldHandler);
                dispatcher.register(KEY_BINDING_COMMAND.SAVE_REVISION, newHandler);
                removeOld();

                expect(dispatcher.dispatch(createKeyboardEvent("s"))).toBe(true);
                expect(oldHandler).not.toHaveBeenCalled();
                expect(newHandler).toHaveBeenCalledOnce();
            }
        );

        it(
            "falls back to application editing commands inside the Assistant",
            () => {
                const dispatcher = new KeyBindingDispatcher();
                const paste = vi.fn();
                dispatcher.register(KEY_BINDING_COMMAND.PASTE, paste);
                const composer = document.createElement("div");
                composer.contentEditable = "true";

                expect(dispatcher.dispatch(createKeyboardEvent("v", { target: composer }), "assistant")).toBe(true);
                expect(paste).toHaveBeenCalledOnce();
            }
        );
    }
);
