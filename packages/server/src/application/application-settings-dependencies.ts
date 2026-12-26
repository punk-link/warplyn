import type { AvailableModelsProvider } from "./settings/connections/ports/available-models-provider.js";
import type { BackupSnapshotCreator } from "./settings/ports/backup-snapshot-creator.js";
import type { CredentialStore } from "./settings/connections/ports/credential-store.js";
import type { SettingsStore } from "./settings/ports/settings-store.js";
import type { SystemDateTimeFormatProvider } from "./settings/ports/system-date-time-format-provider.js";


export interface ApplicationSettingsDependencies {
    settings: SettingsStore;
    dateTimeFormat: SystemDateTimeFormatProvider;
    models: AvailableModelsProvider;
    createConnectionId: () => string;
    backups?: BackupSnapshotCreator;
    credentialStore?: CredentialStore;
}
