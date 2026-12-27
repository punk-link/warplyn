import { defaultGeneralSettings, type GeneralSettings } from "@skladno/shared";
import { useContext, useState } from "react";
import type { EditorialWorkspaceClient } from "../../../application/client.js";
import { InterfaceLocaleContext } from "../../../i18n/interface-locale-context.js";
import type { SettingsSaveFeedback } from "../contracts/settings-save-feedback.js";


export function useGeneralSettingsValues(client: EditorialWorkspaceClient, feedback: SettingsSaveFeedback) {
    const { intl, notify, setStatus } = feedback;
    const setInterfaceLocale = useContext(InterfaceLocaleContext);
    const [general, setGeneral] = useState(defaultGeneralSettings);


    async function saveGeneral(next: GeneralSettings) {
        setGeneral(next);
        setStatus(intl.formatMessage({ id: "settings.saving" }));
        try {
            await client.updateGeneralSettings(next);
            setInterfaceLocale?.(next.interfaceLocale);
            document.documentElement.dataset.animations = next.animationsEnabled ? "on" : "off";
            setStatus(intl.formatMessage({ id: "settings.saved" }));
        } catch {
            setStatus(intl.formatMessage({ id: "settings.saveFailed" }));
            notify({ tone: "error", title: intl.formatMessage({ id: "settings.saveFailed" }) });
        }
    }


    return { value: general, load: setGeneral, save: saveGeneral };
}
