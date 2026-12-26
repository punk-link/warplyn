import { ELECTRON_APPLICATION_METHOD, type ElectronApplicationMethod, type InterfaceLocale } from "@skladno/shared";
import { type ApplicationServices } from "../../application/application-services.js";
import { type ElectronApplicationInvocation } from "./electron-application-invocation.js";


function updateGeneralSettings(
    args: readonly unknown[],
    services: ApplicationServices,
    onInterfaceLocaleChanged?: (locale: InterfaceLocale) => void,
) {
    const saved = services.settings.updateGeneral(args[0]);
    onInterfaceLocaleChanged?.(saved.interfaceLocale);
    return saved;
}


export const settingsInvocations = {
    [ELECTRON_APPLICATION_METHOD.getApplicationSettings]: (_args, services) => services.settings.getSnapshot(),
    [ELECTRON_APPLICATION_METHOD.updateGeneralSettings]: (args, services, _now, onInterfaceLocaleChanged) =>
        updateGeneralSettings(args, services, onInterfaceLocaleChanged),
    [ELECTRON_APPLICATION_METHOD.updateBackupPolicy]: (args, services) => services.settings.updateBackupPolicy(args[0]),
    [ELECTRON_APPLICATION_METHOD.updateKeyBindingOverrides]: (args, services) =>
        services.settings.updateKeyBindingOverrides(args[0]),
    [ELECTRON_APPLICATION_METHOD.addAiConnection]: (args, services) =>
        services.settings.createAiConnection(args[0] as { label?: unknown; environmentVariableName?: unknown }),
    [ELECTRON_APPLICATION_METHOD.updateAiConnection]: (args, services) =>
        services.settings.updateAiConnection(
            String(args[0]),
            args[1] as { label?: unknown; environmentVariableName?: unknown },
        ),
    [ELECTRON_APPLICATION_METHOD.removeAiConnection]: (args, services) =>
        services.settings.deleteAiConnection(String(args[0])),
    [ELECTRON_APPLICATION_METHOD.setAiConnectionActive]: (args, services) =>
        services.settings.setAiConnectionActive(String(args[0]), args[1] === true),
    [ELECTRON_APPLICATION_METHOD.testAiConnection]: (args, services) =>
        services.settings.testAiConnection(String(args[0])),
    [ELECTRON_APPLICATION_METHOD.refreshAiModels]: (_args, services) => services.settings.listAiModels(),
    [ELECTRON_APPLICATION_METHOD.updateModelPreferences]: (args, services) =>
        services.settings.updateModelPreferences(args[0]),
    [ELECTRON_APPLICATION_METHOD.updateAppModel]: (args, services) => services.settings.updateAppModel(args[0]),
    [ELECTRON_APPLICATION_METHOD.updateModelExecutionPolicy]: (args, services) =>
        services.settings.updateModelExecutionPolicy(args[0]),
    [ELECTRON_APPLICATION_METHOD.getPublishingSettings]: (_args, services) => services.publishing.getSettings(),
    [ELECTRON_APPLICATION_METHOD.setPublishingSettings]: (args, services) =>
        services.publishing.setSettings(args[0] as import("@skladno/shared").PublishingSettings),
} satisfies Partial<Record<ElectronApplicationMethod, ElectronApplicationInvocation>>;
