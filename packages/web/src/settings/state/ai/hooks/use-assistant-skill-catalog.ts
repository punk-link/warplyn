import { useEffect, useState } from "react";
import type { AssistantSkillSummary } from "@skladno/shared";
import { useNotifications } from "../../../../notifications/NotificationProvider.js";
import type { AiSettingsControllerInput } from "../contracts/ai-settings-controller-input.js";


export function useAssistantSkillCatalog({ client, intl, aiSettingsOpen }: Pick<AiSettingsControllerInput, "client" | "intl" | "aiSettingsOpen">) {
    const { notifyError } = useNotifications();
    const [skills, setSkills] = useState<AssistantSkillSummary[]>([]);

    useEffect(
        () => {
            if (!aiSettingsOpen)
                return;

            let active = true;
            void client.listAssistantSkills().then(
                (catalog) => {
                    if (active)
                        setSkills(catalog);
                }
            ).catch(
                (error: unknown) => {
                    if (active)
                        notifyError(error, { fallbackMessage: intl.formatMessage({ id: "skills.loadFailed" }) });
                }
            );

            return () => {
                active = false;
            };
        },
        [aiSettingsOpen, client, intl, notifyError]
    );

    return skills;
}

