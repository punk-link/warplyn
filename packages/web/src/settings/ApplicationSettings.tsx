import { type GeneralSettings, type KeyBindingOverrides } from "@skladno/shared";
import { useEffect, useState } from "react";
import type { EditorialWorkspaceClient } from "../application/client.js";
import { getDesktopSettingsClient, getDesktopTelemetryClient } from "../application/desktop-client.js";
import { settingsFocusAreas, useFocusAreaNavigation } from "../ui/focus-area-navigation.js";
import type { SettingsSection } from "./settings-sections.js";
import { useAiSettingsController } from "./hooks/use-ai-settings-controller.js";
import type { useSkillRecovery } from "./recovery/skills/hooks/use-skill-recovery.js";
import { useApplicationSettingsData } from "./state/hooks/use-application-settings-data.js";
import { useLoadedApplicationSettings } from "./state/hooks/use-loaded-application-settings.js";
import { useUpdateFocus } from "./state/hooks/use-update-focus.js";
import { createSettingsSectionRenderers } from "./create-settings-section-renderers.js";
import { ApplicationSettingsSurface } from "./components/ApplicationSettingsSurface.js";


export function ApplicationSettings(
    props: {
        client: EditorialWorkspaceClient;
        back: () => void;
        initialSection?: SettingsSection;
        onKeyBindingsUpdated?: (overrides: KeyBindingOverrides) => void;
        onThemeApplied?: (theme: GeneralSettings["theme"]) => void;
        focusUpdates?: boolean;
        onUpdatesFocused?: () => void;
        openQuickStart?: () => void;
        skillRecovery?: ReturnType<typeof useSkillRecovery>;
    }
) {
    const { client, initialSection = "general", focusUpdates = false } = props;
    const data = useApplicationSettingsData(client, props.onKeyBindingsUpdated);
    const settings = data.snapshot.value;
    const focusAreas = useFocusAreaNavigation(settingsFocusAreas);
    const [section, setSection] = useState<SettingsSection>(initialSection);
    const desktopSettings = getDesktopSettingsClient();
    const telemetry = getDesktopTelemetryClient();
    const ai = useSettingsConnections(client, data.snapshot, data.feedback, desktopSettings, section);
    useEffect(() => setSection(initialSection), [initialSection]);
    useLoadedApplicationSettings(client, data.feedback, data.load);
    useUpdateFocus(focusUpdates, props.onUpdatesFocused, section, setSection, settings);
    const sections = createSettingsSectionRenderers(
        client,
        data,
        ai,
        { settings: desktopSettings, telemetry },
        { setSection, openQuickStart: props.openQuickStart },
        props.skillRecovery,
        settings,
        props.onThemeApplied,
    );
    const sectionContent = (sections[settings ? section : "backups"] ?? sections.backups)();

    return (
        <ApplicationSettingsSurface
            focus={focusAreas}
            navigation={{ section, setSection, back: props.back, status: data.status }}
            content={{ settings, sectionContent }}
            ai={ai}
        />
    );
}


function useSettingsConnections(
    client: EditorialWorkspaceClient,
    snapshot: ReturnType<typeof useApplicationSettingsData>["snapshot"],
    feedback: Pick<ReturnType<typeof useApplicationSettingsData>["feedback"], "intl" | "setStatus">,
    desktopSettings: ReturnType<typeof getDesktopSettingsClient>,
    section: SettingsSection
) {
    return useAiSettingsController(
        {
            client,
            intl: feedback.intl,
            settings: snapshot.value,
            desktopSettings,
            setSettings: snapshot.set,
            setStatus: feedback.setStatus,
            aiSettingsOpen: section === "providers",
        }
    );
}
