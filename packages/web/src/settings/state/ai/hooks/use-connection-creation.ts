import { useState } from "react";
import { AI_PROVIDER, type AiProvider } from "@skladno/shared";
import { useNotifications } from "../../../../notifications/NotificationProvider.js";
import type { AiSettingsControllerInput } from "../contracts/ai-settings-controller-input.js";


export function useConnectionCreation(
    {
        client,
        intl,
        desktopSettings,
        setSettings,
        setStatus,
    }: Pick<AiSettingsControllerInput, "client" | "intl" | "desktopSettings" | "setSettings" | "setStatus">
) {
    const { notifyError } = useNotifications();
    const [connectionProvider, setConnectionProvider] = useState<AiProvider>(AI_PROVIDER.OPENAI);

    const [connectionName, setConnectionName] = useState("");

    const [environmentName, setEnvironmentName] = useState("");

    const [managedConnectionName, setManagedConnectionName] = useState("");

    const [apiKey, setApiKey] = useState("");

    const [connectionError, setConnectionError] = useState<string>();

    const addConnection = async () => {
        setConnectionError(undefined);
        setStatus(intl.formatMessage({ id: "settings.saving" }));
        try {
            const connection = await client.addAiConnection(
                {
                    provider: connectionProvider,
                    label: connectionName,
                    environmentVariableName: environmentName,
                }
            );
            setSettings(
                (current) =>
                    current ? { ...current, connections: [...current.connections, connection] } : current,
            );
            setConnectionName("");
            setEnvironmentName("");
            setStatus(intl.formatMessage({ id: "settings.saved" }));
        } catch (error) {
            setStatus(intl.formatMessage({ id: "settings.saveFailed" }));
            notifyError(error, { fallbackMessage: intl.formatMessage({ id: "settings.connectionAddFailed" }) });
        }
    };

    const addManagedConnection = async () => {
        if (!desktopSettings)
            return;

        setConnectionError(undefined);
        setStatus(intl.formatMessage({ id: "settings.saving" }));
        try {
            const connection = await desktopSettings.addManagedAiConnection(
                {
                    provider: connectionProvider,
                    label: managedConnectionName,
                    apiKey,
                }
            );
            setSettings(
                (current) =>
                    current ? { ...current, connections: [...current.connections, connection] } : current,
            );
            setManagedConnectionName("");
            setApiKey("");
            setStatus(intl.formatMessage({ id: "settings.saved" }));
        } catch (error) {
            setStatus(intl.formatMessage({ id: "settings.saveFailed" }));
            notifyError(error, { fallbackMessage: intl.formatMessage({ id: "settings.connectionAddFailed" }) });
        }
    };

    return {
        provider: { value: connectionProvider, setValue: setConnectionProvider },
        environment: {
            label: { value: connectionName, setValue: setConnectionName },
            variable: {
                value: environmentName,
                setValue: (value: string) => {
                    setEnvironmentName(value);
                    setConnectionError(undefined);
                },
            },
            error: connectionError,
            add: addConnection,
        },
        managed: {
            label: { value: managedConnectionName, setValue: setManagedConnectionName },
            credential: { value: apiKey, setValue: setApiKey },
            add: addManagedConnection,
        },
    };
}
