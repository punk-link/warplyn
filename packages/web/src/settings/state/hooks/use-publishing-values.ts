import { defaultPublishingSettings, type PublishingSettings } from "@skladno/shared";
import { useState } from "react";
import type { EditorialWorkspaceClient } from "../../../application/client.js";
import type { SettingsSaveFeedback } from "../contracts/settings-save-feedback.js";


export function usePublishingValues(client: EditorialWorkspaceClient, feedback: SettingsSaveFeedback) {
    const { intl, notifyError, setStatus } = feedback;

    const [publishingSettings, setPublishingSettings] = useState<PublishingSettings>(defaultPublishingSettings);


    async function savePublishingSettings(next: PublishingSettings) {
        setPublishingSettings(next);

        try {
            await client.setPublishingSettings(next);
            setStatus(intl.formatMessage({ id: "settings.saved" }));
        } catch (error) {
            notifyError(error, { fallbackMessage: intl.formatMessage({ id: "settings.publishingSaveFailed" }) });
        }
    }


    return { value: publishingSettings, load: setPublishingSettings, save: savePublishingSettings };
}
