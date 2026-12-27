import { type AssistantSkillSummary } from "@skladno/shared";
import { useCallback, useEffect, useState } from "react";
import { useIntl } from "react-intl";
import type { EditorialWorkspaceClient } from "../../../../application/client.js";
import { useNotifications } from "../../../../notifications/NotificationProvider.js";


export function useAuthorSkills(client: EditorialWorkspaceClient) {
    const intl = useIntl();
    const { notifyError } = useNotifications();
    const [authorSkills, setAuthorSkills] = useState<readonly AssistantSkillSummary[]>([]);
    const loadAuthorSkills = useCallback(
        async function loadCatalog() {
            try {
                setAuthorSkills(await client.listAssistantSkills());
            } catch (error) {
                notifyError(
                    error,
                    {
                        fallbackMessage: intl.formatMessage({ id: "skills.loadFailed" }),
                        action: { label: intl.formatMessage({ id: "assistant.retry" }), onAction: () => void loadCatalog() },
                    }
                );
            }
        },
        [client, intl, notifyError]
    );
    useEffect(
        () => {
            void loadAuthorSkills();
        },
        [loadAuthorSkills]
    );

    return { authorSkills, loadAuthorSkills };
}
