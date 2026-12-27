import { type KeyBindingOverrides } from "@skladno/shared";
import { useState } from "react";
import type { EditorialWorkspaceClient } from "../../../application/client.js";
import type { SettingsSaveFeedback } from "../contracts/settings-save-feedback.js";


export function useKeyBindingValues(
    client: EditorialWorkspaceClient,
    feedback: SettingsSaveFeedback,
    onKeyBindingsUpdated?: (overrides: KeyBindingOverrides) => void,
) {
    const { intl, notifyError, setStatus } = feedback;

    const [keyBindingOverrides, setKeyBindingOverrides] = useState<KeyBindingOverrides>({});


    async function saveKeyBindingOverrides(next: KeyBindingOverrides) {
        setKeyBindingOverrides(next);
        setStatus(intl.formatMessage({ id: "settings.saving" }));
        try {
            await client.updateKeyBindingOverrides(next);
            onKeyBindingsUpdated?.(next);
            setStatus(intl.formatMessage({ id: "settings.saved" }));
        } catch (error) {
            setStatus(intl.formatMessage({ id: "settings.saveFailed" }));
            notifyError(error, { fallbackMessage: intl.formatMessage({ id: "settings.saveFailed" }) });
            throw error;
        }
    }


    return { value: keyBindingOverrides, load: setKeyBindingOverrides, save: saveKeyBindingOverrides };
}
