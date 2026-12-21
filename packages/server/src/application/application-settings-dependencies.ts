import type { AvailableModelsProvider } from "./settings/available-models-provider.js";
import type { BackupSnapshotCreator } from "./settings/backup-snapshot-creator.js";
import type { CredentialStore } from "./settings/credential-store.js";
import type { SettingsStore } from "./settings/settings-store.js";
import type { SystemDateTimeFormatProvider } from "./settings/system-date-time-format-provider.js";


export interface ApplicationSettingsDependencies {
    settings: SettingsStore;
    dateTimeFormat: SystemDateTimeFormatProvider;
    models: AvailableModelsProvider;
    createConnectionId: () => string;
    backups?: BackupSnapshotCreator;
    credentialStore?: CredentialStore;
}
