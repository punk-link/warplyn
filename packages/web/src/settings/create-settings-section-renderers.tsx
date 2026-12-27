import { type ApplicationSettingsSnapshot, type GeneralSettings } from "@skladno/shared";
import type { EditorialWorkspaceClient } from "../application/client.js";
import { getDesktopSettingsClient, getDesktopTelemetryClient } from "../application/desktop-client.js";
import { AiSettingsSection } from "./components/ai/AiSettingsSection.js";
import { AboutSettingsSection } from "./components/application/AboutSettingsSection.js";
import { AssistantBehaviorSettings } from "./components/AssistantBehaviorSettings.js";
import { GeneralSettingsSection } from "./components/general/GeneralSettingsSection.js";
import { KeyBindingSettings } from "./components/general/KeyBindingSettings.js";
import { LanguageDefaultsSettingsSection } from "./components/general/LanguageDefaultsSettingsSection.js";
import { SpellingSettingsSection } from "./components/general/SpellingSettingsSection.js";
import { PublishingSettingsSection } from "./components/PublishingSettingsSection.js";
import { DataBackupsSettingsSection } from "./components/recovery/DataBackupsSettingsSection.js";
import { SkillRecoverySettings } from "./components/recovery/SkillRecoverySettings.js";
import type { SettingsSection } from "./settings-sections.js";
import { useAiSettingsController } from "./hooks/use-ai-settings-controller.js";
import type { useSkillRecovery } from "./recovery/skills/hooks/use-skill-recovery.js";
import type { ReactNode } from "react";
import type { useApplicationSettingsData } from "./state/hooks/use-application-settings-data.js";

type SettingsViewPreferences = Pick<
    ReturnType<typeof useApplicationSettingsData>,
    "general" | "models" | "backups" | "bindings" | "publishing"
>;


export function createSettingsSectionRenderers(
    client: EditorialWorkspaceClient,
    preferences: SettingsViewPreferences,
    ai: ReturnType<typeof useAiSettingsController>,
    native: {
        settings: ReturnType<typeof getDesktopSettingsClient>;
        telemetry: ReturnType<typeof getDesktopTelemetryClient>;
    },
    navigation: { setSection: (section: SettingsSection) => void; openQuickStart?: () => void },
    recovery: ReturnType<typeof useSkillRecovery> | undefined,
    snapshot: ApplicationSettingsSnapshot | undefined,
    onThemeApplied?: (theme: GeneralSettings["theme"]) => void,
): Record<SettingsSection, () => ReactNode> {
    return {
        backups: () => (
            <DataBackupsSettingsSection
                client={client}
                backupPolicy={preferences.backups.value}
                save={preferences.backups.save}
            />
        ),
        general: () => (
            <GeneralSettingsSection
                general={preferences.general.value}
                save={preferences.general.save}
                applyTheme={onThemeApplied}
                telemetry={native.telemetry}
            />
        ),
        keyBindings: () => (
            <KeyBindingSettings
                general={preferences.general.value}
                saveGeneral={preferences.general.save}
                overrides={preferences.bindings.value}
                save={preferences.bindings.save}
            />
        ),
        ai: () => (
            <>
                {recovery && (
                    <SkillRecoverySettings recovery={recovery} openBackups={() => navigation.setSection("backups")} />
                )}
                <AssistantBehaviorSettings general={preferences.general.value} save={preferences.general.save} />
            </>
        ),
        providers: () => (
            <AiSettingsSection
                settings={snapshot!}
                general={preferences.general.value}
                saveGeneral={preferences.general.save}
                preferences={preferences.models.preferences}
                appModel={preferences.models.appModel}
                saveModelExecutionPolicy={preferences.models.saveModelExecutionPolicy}
                models={ai.catalog.models}
                skills={ai.skills}
                connectionProvider={ai.creation.provider.value}
                connectionName={ai.creation.environment.label.value}
                environmentName={ai.creation.environment.variable.value}
                managedConnectionName={ai.creation.managed.label.value}
                apiKey={ai.creation.managed.credential.value}
                connectionError={ai.creation.environment.error}
                setConnectionProvider={ai.creation.provider.setValue}
                setConnectionName={ai.creation.environment.label.setValue}
                setEnvironmentName={ai.creation.environment.variable.setValue}
                setManagedConnectionName={ai.creation.managed.label.setValue}
                setApiKey={ai.creation.managed.credential.setValue}
                onAddConnection={() => void ai.creation.environment.add()}
                onAddManagedConnection={native.settings ? () => void ai.creation.managed.add() : undefined}
                onSetConnectionActive={(connectionId, active) => void ai.connections.setActive(connectionId, active)}
                onRequestConnectionRename={ai.connections.rename.request}
                canRenameManagedConnection={Boolean(native.settings)}
                onRequestConnectionRemoval={ai.connections.removal.request}
                onRefreshModels={() => void ai.catalog.refresh()}
                savePreferences={preferences.models.savePreferences}
                saveAppModel={preferences.models.saveAppModel}
            />
        ),
        publishing: () => (
            <PublishingSettingsSection publishing={preferences.publishing.value} save={preferences.publishing.save} />
        ),
        languages: () => (
            <LanguageDefaultsSettingsSection general={preferences.general.value} save={preferences.general.save} />
        ),
        spelling: () => <SpellingSettingsSection />,
        about: () => <AboutSettingsSection openQuickStart={navigation.openQuickStart} />,
    };
}
