import { type ApplicationSettingsSnapshot } from "@skladno/shared";
import { useEffect } from "react";
import type { SettingsSection } from "../../settings-sections.js";


export function useUpdateFocus(
    focusUpdates: boolean,
    onUpdatesFocused: (() => void) | undefined,
    section: SettingsSection,
    setSection: (section: SettingsSection) => void,
    settings: ApplicationSettingsSnapshot | undefined,
) {
    useEffect(
        () => {
            if (!focusUpdates)
                return;

            setSection("about");
        },
        [focusUpdates, setSection]
    );
    useEffect(
        () => {
            if (!focusUpdates || section !== "about" || !settings)
                return;

            requestAnimationFrame(
                () => {
                    document.getElementById("settings-updates")?.focus();
                    onUpdatesFocused?.();
                }
            );
        },
        [focusUpdates, onUpdatesFocused, section, settings]
    );
}
