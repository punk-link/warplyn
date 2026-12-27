import { type ApplicationSettingsSnapshot, type KeyBindingOverrides } from "@skladno/shared";
import { useState } from "react";
import { useIntl } from "react-intl";
import type { EditorialWorkspaceClient } from "../../../application/client.js";
import { useNotifications } from "../../../notifications/NotificationProvider.js";
import { useGeneralSettingsValues } from "./use-general-settings-values.js";
import { useModelSettingsValues } from "./use-model-settings-values.js";
import { useBackupPolicyValues } from "./use-backup-policy-values.js";
import { useKeyBindingValues } from "./use-key-binding-values.js";
import { usePublishingValues } from "./use-publishing-values.js";
import type { SettingsSaveFeedback } from "../contracts/settings-save-feedback.js";
import type { SettingsHydration } from "../contracts/settings-hydration.js";


export function useApplicationSettingsData(
    client: EditorialWorkspaceClient,
    onKeyBindingsUpdated?: (overrides: KeyBindingOverrides) => void,
) {
    const intl = useIntl();
    const { notify, notifyError } = useNotifications();
    const [settings, setSettings] = useState<ApplicationSettingsSnapshot>();
    const [status, setStatus] = useState(() => intl.formatMessage({ id: "settings.loading" }));
    const feedback: SettingsSaveFeedback = { intl, notify, notifyError, setStatus };
    const general = useGeneralSettingsValues(client, feedback);
    const models = useModelSettingsValues(client, feedback, setSettings);
    const backups = useBackupPolicyValues(client, feedback);
    const bindings = useKeyBindingValues(client, feedback, onKeyBindingsUpdated);
    const publishing = usePublishingValues(client, feedback);
    const load: SettingsHydration = {
        setSettings,
        setGeneral: general.load,
        setPreferences: models.setPreferences,
        setAppModel: models.setAppModel,
        setBackupPolicy: backups.load,
        setKeyBindingOverrides: bindings.load,
        setPublishingSettings: publishing.load,
    };

    return {
        snapshot: { value: settings, set: setSettings },
        feedback,
        status,
        general,
        models,
        backups,
        bindings,
        publishing,
        load,
    };
}
