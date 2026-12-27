import { KEY_BINDING_COMMAND } from "@skladno/shared";
import { useLayoutEffect, useRef } from "react";
import type { KeyBindingDispatcher } from "../../../../../key-bindings/dispatcher.js";
import type { ArticleWorkspaceState } from "../../../articles/article-workspace-state.js";
import type { WorkspaceLayoutState } from "../../../preferences/hooks/useWorkspaceLayout.js";
import type { WorkspaceActions } from "./use-workspace-actions.js";


export function useWorkspaceShortcuts(
    { dispatcher, active, actions, layout, save, openStyleProfile }: {
        openStyleProfile: () => void;
        dispatcher: KeyBindingDispatcher;
        active: boolean;
        actions: WorkspaceActions;
        layout: WorkspaceLayoutState;
        save: ArticleWorkspaceState["save"];
    }
) {
    const shortcutActions = useRef(
        {
            createBlank: actions.createBlank,
            openStyleProfile,
            save,
            enterSettings: actions.enterSettings,
            setFocusMode: layout.setFocusMode,
            libraryCollapsed: layout.libraryCollapsed,
            setLibraryCollapsed: layout.setLibraryCollapsed,
            assistantCollapsed: layout.assistantCollapsed,
            setAssistantCollapsed: layout.setAssistantCollapsed,
            setView: layout.setView,
        }
    );
    shortcutActions.current = {
        openStyleProfile,
        createBlank: actions.createBlank,
        save,
        enterSettings: actions.enterSettings,
        setFocusMode: layout.setFocusMode,
        libraryCollapsed: layout.libraryCollapsed,
        setLibraryCollapsed: layout.setLibraryCollapsed,
        assistantCollapsed: layout.assistantCollapsed,
        setAssistantCollapsed: layout.setAssistantCollapsed,
        setView: layout.setView,
    };

    useLayoutEffect(
        () => {
            if (!active)
                return;


            function toggleFocusMode() {
                const activeElement = document.activeElement;
                const focusWillBeLost = !(activeElement instanceof HTMLElement) ||
                activeElement === document.body ||
                Boolean(activeElement.closest("[data-workspace-panel]"));

                if (focusWillBeLost)
                    document.querySelector<HTMLElement>("[data-article-workspace]")?.focus({ preventScroll: true });

                shortcutActions.current.setFocusMode((current) => !current);
            }


            const unregister = [
                dispatcher.register(KEY_BINDING_COMMAND.NEW_ARTICLE, () => void shortcutActions.current.createBlank()),
                dispatcher.register(
                    KEY_BINDING_COMMAND.EDITOR_NOTES,
                    () => {
                        document.querySelector<HTMLButtonElement>('button[data-editor-command="note"]')?.click();
                    }
                ),
                dispatcher.register(KEY_BINDING_COMMAND.SAVE_REVISION, () => void shortcutActions.current.save().catch(() => undefined)),
                dispatcher.register(KEY_BINDING_COMMAND.OPEN_SETTINGS, () => shortcutActions.current.enterSettings()),
                dispatcher.register(KEY_BINDING_COMMAND.TOGGLE_FOCUS_MODE, toggleFocusMode),
                dispatcher.register(
                    KEY_BINDING_COMMAND.TOGGLE_ARTICLE_LIBRARY,
                    () =>
                        shortcutActions.current.setLibraryCollapsed(!shortcutActions.current.libraryCollapsed)
                ),
                dispatcher.register(
                    KEY_BINDING_COMMAND.TOGGLE_EDITORIAL_ASSISTANT,
                    () =>
                        shortcutActions.current.setAssistantCollapsed(!shortcutActions.current.assistantCollapsed)
                ),
                dispatcher.register(KEY_BINDING_COMMAND.VIEW_WRITE, () => shortcutActions.current.setView("write")),
                dispatcher.register(KEY_BINDING_COMMAND.VIEW_PROPOSAL, () => shortcutActions.current.setView("proposal")),
                dispatcher.register(KEY_BINDING_COMMAND.VIEW_REVISIONS, () => shortcutActions.current.setView("revisions")),
                dispatcher.register(KEY_BINDING_COMMAND.VIEW_FACT_CHECK, () => shortcutActions.current.setView("fact-check")),
                dispatcher.register(KEY_BINDING_COMMAND.VIEW_STYLE_PROFILE, () => shortcutActions.current.openStyleProfile()),
                dispatcher.register(KEY_BINDING_COMMAND.VIEW_TRANSLATIONS, () => shortcutActions.current.setView("translations")),
            ];

            return () => unregister.forEach((remove) => remove());
        },
        [dispatcher, active]
    );
}

