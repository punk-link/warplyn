import { ELECTRON_APPLICATION_METHOD, type EditorialWorkspaceClient } from "@skladno/shared";
import type { ElectronApplicationInvoke } from "./ports/electron-application-invoke.js";


export function createSettingsClient(
    invoke: ElectronApplicationInvoke,
): Pick<
    EditorialWorkspaceClient,
    | "getApplicationSettings"
    | "updateGeneralSettings"
    | "updateBackupPolicy"
    | "updateKeyBindingOverrides"
    | "addAiConnection"
    | "updateAiConnection"
    | "removeAiConnection"
    | "setAiConnectionActive"
    | "testAiConnection"
    | "refreshAiModels"
    | "updateModelPreferences"
    | "updateAppModel"
    | "updateModelExecutionPolicy"
> {
    return {
        getApplicationSettings: () => invoke(ELECTRON_APPLICATION_METHOD.getApplicationSettings),
        updateGeneralSettings: (input) => invoke(ELECTRON_APPLICATION_METHOD.updateGeneralSettings, input),
        updateBackupPolicy: (input) => invoke(ELECTRON_APPLICATION_METHOD.updateBackupPolicy, input),
        updateKeyBindingOverrides: (input) => invoke(ELECTRON_APPLICATION_METHOD.updateKeyBindingOverrides, input),
        addAiConnection: (input) => invoke(ELECTRON_APPLICATION_METHOD.addAiConnection, input),
        updateAiConnection: (connectionId, input) =>
            invoke(ELECTRON_APPLICATION_METHOD.updateAiConnection, connectionId, input),
        removeAiConnection: (connectionId) => invoke(ELECTRON_APPLICATION_METHOD.removeAiConnection, connectionId),
        setAiConnectionActive: (connectionId, active) =>
            invoke(ELECTRON_APPLICATION_METHOD.setAiConnectionActive, connectionId, active),
        testAiConnection: (connectionId) => invoke(ELECTRON_APPLICATION_METHOD.testAiConnection, connectionId),
        refreshAiModels: () => invoke(ELECTRON_APPLICATION_METHOD.refreshAiModels),
        updateModelPreferences: (input) => invoke(ELECTRON_APPLICATION_METHOD.updateModelPreferences, input),
        updateAppModel: (input) => invoke(ELECTRON_APPLICATION_METHOD.updateAppModel, input),
        updateModelExecutionPolicy: (input) => invoke(ELECTRON_APPLICATION_METHOD.updateModelExecutionPolicy, input),
    };
}
