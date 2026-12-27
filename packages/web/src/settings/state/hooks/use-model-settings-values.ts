import {
    type AppModelPreference,
    type ApplicationSettingsSnapshot,
    type ModelExecutionPolicySettings,
    type ModelPreferences,
} from "@skladno/shared";
import { useState } from "react";
import type { EditorialWorkspaceClient } from "../../../application/client.js";
import type { SettingsSaveFeedback } from "../contracts/settings-save-feedback.js";
import type { Dispatch, SetStateAction } from "react";


export function useModelSettingsValues(
    client: EditorialWorkspaceClient,
    feedback: SettingsSaveFeedback,
    setSettings: Dispatch<SetStateAction<ApplicationSettingsSnapshot | undefined>>,
) {
    const { intl, notify, setStatus } = feedback;

    const [preferences, setPreferences] = useState<ModelPreferences>({ defaultModel: "", skillOverrides: {} });
    const [appModel, setAppModel] = useState<AppModelPreference>();


    async function savePreferences(next: ModelPreferences) {
        setPreferences(next);
        setStatus(intl.formatMessage({ id: "settings.saving" }));
        try {
            await client.updateModelPreferences(next);
            setStatus(intl.formatMessage({ id: "settings.saved" }));
        } catch {
            setStatus(intl.formatMessage({ id: "settings.modelSaveFailed" }));
            notify({ tone: "error", title: intl.formatMessage({ id: "settings.modelSaveFailed" }) });
        }
    }


    async function saveAppModel(next: AppModelPreference | null) {
        setAppModel(next ?? undefined);
        setStatus(intl.formatMessage({ id: "settings.saving" }));
        try {
            await client.updateAppModel(next);
            setStatus(intl.formatMessage({ id: "settings.saved" }));
        } catch {
            setStatus(intl.formatMessage({ id: "settings.modelSaveFailed" }));
            notify({ tone: "error", title: intl.formatMessage({ id: "settings.modelSaveFailed" }) });
        }
    }


    async function saveModelExecutionPolicy(next: ModelExecutionPolicySettings) {
        setSettings((current) => (current ? { ...current, modelExecutionPolicy: next } : current));
        setStatus(intl.formatMessage({ id: "settings.saving" }));
        try {
            const saved = await client.updateModelExecutionPolicy(next);
            setSettings((current) => (current ? { ...current, modelExecutionPolicy: saved } : current));
            setStatus(intl.formatMessage({ id: "settings.saved" }));
        } catch {
            setStatus(intl.formatMessage({ id: "settings.modelSaveFailed" }));
            notify({ tone: "error", title: intl.formatMessage({ id: "settings.modelSaveFailed" }) });
        }
    }


    return {
        preferences,
        appModel,
        setPreferences,
        setAppModel,
        savePreferences,
        saveAppModel,
        saveModelExecutionPolicy,
    };
}
