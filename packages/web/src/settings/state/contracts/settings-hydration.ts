import {
    type AppModelPreference,
    type ApplicationSettingsSnapshot,
    type BackupPolicy,
    type GeneralSettings,
    type KeyBindingOverrides,
    type ModelPreferences,
    type PublishingSettings,
} from "@skladno/shared";


export interface SettingsHydration {
    setSettings(value: ApplicationSettingsSnapshot): void;
    setGeneral(value: GeneralSettings): void;
    setPreferences(value: ModelPreferences): void;
    setAppModel(value: AppModelPreference | undefined): void;
    setBackupPolicy(value: BackupPolicy): void;
    setKeyBindingOverrides(value: KeyBindingOverrides): void;
    setPublishingSettings(value: PublishingSettings): void;
}
