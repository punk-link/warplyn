import type { SettingsSection } from "./contracts/settings-section.js";
export const settingsSections: {
    id: SettingsSection;
    label: "settings.general" | "settings.keyBindings" | "settings.providers" | "settings.ai"
        | "settings.publishing" | "settings.languageDefaults" | "settings.spelling" | "settings.dataBackups" | "settings.about";
}[] = [
    { id: "general", label: "settings.general" },
    { id: "keyBindings", label: "settings.keyBindings" },
    { id: "providers", label: "settings.providers" },
    { id: "ai", label: "settings.ai" },
    { id: "publishing", label: "settings.publishing" },
    { id: "languages", label: "settings.languageDefaults" },
    { id: "spelling", label: "settings.spelling" },
    { id: "backups", label: "settings.dataBackups" },
    { id: "about", label: "settings.about" },
];

export type { SettingsSection } from "./contracts/settings-section.js";
