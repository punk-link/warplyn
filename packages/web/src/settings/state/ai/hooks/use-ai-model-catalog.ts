import { useCallback, useEffect, useState } from "react";
import { getAiModelPreferenceId, type AiConnection, type AvailableAiModel } from "@skladno/shared";
import { useNotifications } from "../../../../notifications/NotificationProvider.js";
import type { AiSettingsControllerInput } from "../contracts/ai-settings-controller-input.js";


export function useAiModelCatalog(
    {
        client,
        intl,
        settings,
        aiSettingsOpen,
    }: Pick<AiSettingsControllerInput, "client" | "intl" | "settings" | "aiSettingsOpen">
) {
    const { notifyError } = useNotifications();
    const [models, setModels] = useState<AvailableAiModel[]>([]);

    const refreshModels = useCallback(
        async () => {
            try {
                setModels(getAvailableModels(await client.refreshAiModels(), settings?.connections ?? []));
            } catch (error) {
                notifyError(error, { fallbackMessage: intl.formatMessage({ id: "settings.modelsLoadFailed" }) });
            }
        },
        [client, intl, notifyError, settings?.connections]
    );

    useEffect(
        () => {
            if (!aiSettingsOpen || !settings?.connections.some((connection) => connection.active !== false))
                return;

            void refreshModels();
        },
        [aiSettingsOpen, refreshModels, settings?.connections]
    );

    return { models, refresh: refreshModels, clear: () => setModels([]) };
}


function isAvailableAiModel(value: unknown): value is AvailableAiModel {
    if (!value || typeof value !== "object")
        return false;

    return "id" in value && typeof value.id === "string" && "model" in value && typeof value.model === "string";
}


function getAvailableModels(value: unknown, connections: AiConnection[]): AvailableAiModel[] {
    const fallback = connections.find((connection) => connection.active !== false);
    return Array.isArray(value)
        ? value.flatMap(
            (item): AvailableAiModel[] => {
                if (typeof item === "string" && fallback)
                    return [
                        {
                            id: getAiModelPreferenceId(fallback.id, item),
                            model: item,
                            connectionId: fallback.id,
                            provider: fallback.provider,
                        },
                    ];

                return isAvailableAiModel(item) ? [item] : [];
            }
        )
        : [];
}
