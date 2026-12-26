import { defaultGeneralSettings, defaultModelExecutionPolicySettings, type ApplicationSettingsSnapshot } from "@skladno/shared";
import { cleanup } from "@testing-library/react";


export function settingsSnapshot(): ApplicationSettingsSnapshot {
    return {
        general: defaultGeneralSettings,
        connections: [],
        modelPreferences: { defaultModel: "", skillOverrides: {} },
        modelExecutionPolicy: defaultModelExecutionPolicySettings,
        backupPolicy: { schedule: "off", retention: { mode: "count", count: 7 } },
        keyBindingOverrides: {},
    };
}


export function resetApplicationSettingsTestEnvironment() {
    cleanup();
    window.skladnoDesktop = undefined;
    window.skladnoUpdates = undefined;
    window.skladnoTelemetry = undefined;
}
