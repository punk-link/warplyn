import { useState } from "react";
import type { AiConnection } from "@skladno/shared";
import { useNotifications } from "../../../../notifications/NotificationProvider.js";
import type { AiSettingsControllerInput } from "../contracts/ai-settings-controller-input.js";


export function useConnectionManagement(
    {
        client,
        intl,
        desktopSettings,
        setSettings,
        setStatus,
    }: Pick<AiSettingsControllerInput, "client" | "intl" | "desktopSettings" | "setSettings" | "setStatus">,
    clearModels: () => void,
) {
    const { notifyError } = useNotifications();
    const [connectionPendingRemoval, setConnectionPendingRemoval] = useState<AiConnection>();

    const [connectionPendingRename, setConnectionPendingRename] = useState<AiConnection>();

    const [renamedConnectionLabel, setRenamedConnectionLabel] = useState("");

    const setConnectionActive = async (connectionId: string, active: boolean) => {
        setStatus(intl.formatMessage({ id: "settings.saving" }));
        try {
            const connection = await client.setAiConnectionActive(connectionId, active);
            setSettings(
                (current) =>
                    current
                        ? {
                            ...current,
                            connections: current.connections.map(
                                (item) =>
                                    item.id === connection.id ? connection : item,
                            ),
                        }
                        : current,
            );
            clearModels();
            setStatus(intl.formatMessage({ id: "settings.saved" }));
        } catch (error) {
            setStatus(intl.formatMessage({ id: "settings.saveFailed" }));
            notifyError(error, { fallbackMessage: intl.formatMessage({ id: "settings.connectionUpdateFailed" }) });
        }
    };

    const renameManagedConnection = async () => {
        if (!connectionPendingRename)
            return;

        setStatus(intl.formatMessage({ id: "settings.saving" }));
        try {
            const source = connectionPendingRename.credentialSource;
            let connection: AiConnection;
            if (source.kind === "managed") {
                if (!desktopSettings)
                    return;

                connection = await desktopSettings.renameManagedAiConnection(
                    connectionPendingRename.id,
                    renamedConnectionLabel,
                );
            } else {
                connection = await client.updateAiConnection(
                    connectionPendingRename.id,
                    {
                        label: renamedConnectionLabel,
                        environmentVariableName: source.environmentVariableName,
                    }
                );
            }

            setSettings(
                (current) =>
                    current
                        ? {
                            ...current,
                            connections: current.connections.map(
                                (item) =>
                                    item.id === connection.id ? connection : item,
                            ),
                        }
                        : current,
            );
            setConnectionPendingRename(undefined);
            setStatus(intl.formatMessage({ id: "settings.saved" }));
        } catch (error) {
            setStatus(intl.formatMessage({ id: "settings.saveFailed" }));
            notifyError(error, { fallbackMessage: intl.formatMessage({ id: "settings.connectionUpdateFailed" }) });
        }
    };

    const requestManagedConnectionRename = (connection: AiConnection) => {
        setConnectionPendingRename(connection);
        setRenamedConnectionLabel(connection.label);
    };

    const removeConnection = async () => {
        if (!connectionPendingRemoval)
            return;

        setStatus(intl.formatMessage({ id: "settings.saving" }));
        try {
            await client.removeAiConnection(connectionPendingRemoval.id);
            setSettings(
                (current) =>
                    current
                        ? {
                            ...current,
                            connections: current.connections.filter(
                                (connection) => connection.id !== connectionPendingRemoval.id,
                            ),
                        }
                        : current,
            );
            setConnectionPendingRemoval(undefined);
            clearModels();
            setStatus(intl.formatMessage({ id: "settings.saved" }));
        } catch (error) {
            setStatus(intl.formatMessage({ id: "settings.saveFailed" }));
            notifyError(error, { fallbackMessage: intl.formatMessage({ id: "settings.connectionRemoveFailed" }) });
        }
    };

    return {
        removal: { pending: connectionPendingRemoval, request: setConnectionPendingRemoval, confirm: removeConnection },
        rename: {
            pending: connectionPendingRename,
            label: renamedConnectionLabel,
            setLabel: setRenamedConnectionLabel,
            request: requestManagedConnectionRename,
            close: () => setConnectionPendingRename(undefined),
            confirm: renameManagedConnection,
        },
        setActive: setConnectionActive,
    };
}
