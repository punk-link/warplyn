import { useEffect } from "react";
import type { EditorialWorkspaceClient } from "../../../application/client.js";
import type { SettingsSaveFeedback } from "../contracts/settings-save-feedback.js";
import type { SettingsHydration } from "../contracts/settings-hydration.js";


export function useLoadedApplicationSettings(
    client: EditorialWorkspaceClient,
    feedback: SettingsSaveFeedback,
    hydration: SettingsHydration,
) {
    const { intl, notifyError, setStatus } = feedback;
    const {
        setSettings,
        setGeneral,
        setPreferences,
        setAppModel,
        setBackupPolicy,
        setKeyBindingOverrides,
        setPublishingSettings,
    } = hydration;
    useEffect(
        () => {
            void client
                .getApplicationSettings()
                .then(
                    (loaded) => {
                        setSettings(loaded);
                        setGeneral(loaded.general);
                        document.documentElement.dataset.animations = loaded.general.animationsEnabled === false ? "off" : "on";
                        setPreferences(loaded.modelPreferences);
                        setAppModel(loaded.appModel);
                        setBackupPolicy(loaded.backupPolicy);
                        setKeyBindingOverrides(loaded.keyBindingOverrides);
                        setStatus(intl.formatMessage({ id: "settings.saved" }));
                    }
                )
                .catch(
                    (error) => {
                        setStatus(intl.formatMessage({ id: "settings.loadingFailed" }));
                        notifyError(error, { fallbackMessage: intl.formatMessage({ id: "settings.loadingFailed" }) });
                    }
                );
            void client
                .getPublishingSettings()
                .then(setPublishingSettings)
                .catch(
                    (error) =>
                        notifyError(error, { fallbackMessage: intl.formatMessage({ id: "settings.loadingFailed" }) }),
                );
        },
        [
            client,
            intl,
            notifyError,
            setStatus,
            setSettings,
            setGeneral,
            setPreferences,
            setAppModel,
            setBackupPolicy,
            setKeyBindingOverrides,
            setPublishingSettings,
        ]
    );
}
