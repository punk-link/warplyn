import { type BackupPolicy } from "@skladno/shared";
import { useState } from "react";
import type { EditorialWorkspaceClient } from "../../../application/client.js";
import type { SettingsSaveFeedback } from "../contracts/settings-save-feedback.js";


export function useBackupPolicyValues(client: EditorialWorkspaceClient, feedback: SettingsSaveFeedback) {
    const { intl, notify, setStatus } = feedback;

    const [backupPolicy, setBackupPolicy] = useState<BackupPolicy>(
        {
            schedule: "off",
            retention: { mode: "count", count: 7 },
        }
    );


    async function saveBackupPolicy(next: BackupPolicy) {
        setBackupPolicy(next);
        setStatus(intl.formatMessage({ id: "settings.saving" }));
        try {
            await client.updateBackupPolicy(next);
            setStatus(intl.formatMessage({ id: "settings.saved" }));
        } catch {
            setStatus(intl.formatMessage({ id: "settings.backupSaveFailed" }));
            notify({ tone: "error", title: intl.formatMessage({ id: "settings.backupSaveFailed" }) });
        }
    }


    return { value: backupPolicy, load: setBackupPolicy, save: saveBackupPolicy };
}
