import type {
    AssistantSkillSummary,
    AiConnection,
    AiProvider,
    AppModelPreference,
    ApplicationSettingsSnapshot,
    AvailableAiModel,
    GeneralSettings,
    ModelExecutionPolicySettings,
    ModelPreferences,
} from "@skladno/shared";


interface AiModelSettingsActions {
    onRefreshModels: () => void;
    savePreferences: (next: ModelPreferences) => Promise<void>;
    saveAppModel: (next: AppModelPreference | null) => Promise<void>;
    saveModelExecutionPolicy: (next: ModelExecutionPolicySettings) => Promise<void>;
}


export interface AiSettingsSectionProps extends AiModelSettingsActions {
    settings: ApplicationSettingsSnapshot;
    general: GeneralSettings;
    saveGeneral: (next: GeneralSettings) => Promise<void>;
    preferences: ModelPreferences;
    appModel?: AppModelPreference;
    models: AvailableAiModel[];
    skills?: readonly AssistantSkillSummary[];
    connectionProvider: AiProvider;
    connectionName: string;
    environmentName: string;
    managedConnectionName: string;
    apiKey: string;
    connectionError?: string;
    setConnectionProvider: (value: AiProvider) => void;
    setConnectionName: (value: string) => void;
    setEnvironmentName: (value: string) => void;
    setManagedConnectionName: (value: string) => void;
    setApiKey: (value: string) => void;
    onAddConnection: () => void;
    onAddManagedConnection?: () => void;
    onSetConnectionActive: (connectionId: string, active: boolean) => void;
    onRequestConnectionRename?: (connection: AiConnection) => void;
    canRenameManagedConnection: boolean;
    onRequestConnectionRemoval: (connection: AiConnection) => void;
}
