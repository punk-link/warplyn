
import {
    AI_PROVIDER,
    type AiProvider,
    type AppModelPreference,
    type AssistantSkillSummary,
    type AvailableAiModel,
    type ModelPreferences,
} from "@skladno/shared";
import { useRef, useState } from "react";
import { useIntl } from "react-intl";
import { getSkillPresentation } from "../../../i18n/skill-presentation.js";
import { ChevronDownIcon } from "../../../ui/icons.js";
import { Button, DisclosureRegion } from "../../../ui/primitives.js";
import { SettingRow, SettingsGroup } from "../SettingRow.js";
import { ModelAndReasoning } from "./AiModelSelect.js";


interface AiModelsData {
    skills?: readonly AssistantSkillSummary[];
    preferences: ModelPreferences;
    appModel?: AppModelPreference;
    models: AvailableAiModel[];
    settingsConnections: { active?: boolean; provider: AiProvider }[];
}


interface AiModelsActions {
    onRefreshModels: () => void;
    savePreferences: (next: ModelPreferences) => Promise<void>;
    saveAppModel: (next: AppModelPreference | null) => Promise<void>;
}


export function AiModelsSection({ data, actions }: { data: AiModelsData; actions: AiModelsActions }) {
    const { preferences, appModel, models, settingsConnections } = data;
    const { onRefreshModels, savePreferences, saveAppModel } = actions;
    const intl = useIntl();
    const selectedProvider = (model: string) =>
        model
            ? (models.find((item) => item.id === model || item.model === model)?.provider ??
              settingsConnections.find((connection) => connection.active !== false)?.provider)
            : undefined;
    const editorialSkills = (data.skills ?? [])
        .filter((skill) => skill.execution?.capability !== "manage_skills")
        .map((skill) => getSkillPresentation(skill, intl));
    const { modelProps } = useModelChoices(models, preferences, savePreferences);

    return <SettingsGroup label={intl.formatMessage({ id: "settings.models" })}>
        <DefaultModelSetting
            preferences={preferences}
            modelProps={modelProps}
            selectedProvider={selectedProvider}
            savePreferences={savePreferences}
            onRefreshModels={onRefreshModels} />
        <AppModelSetting
            appModel={appModel}
            modelProps={modelProps}
            selectedProvider={selectedProvider}
            saveAppModel={saveAppModel} />
        <SkillModelOverrides
            editorialSkills={editorialSkills}
            preferences={preferences}
            savePreferences={savePreferences}
            modelProps={modelProps}
            selectedProvider={selectedProvider} />
    </SettingsGroup>;
}


function SkillModelOverrides(
    {
        editorialSkills,
        preferences,
        savePreferences,
        modelProps,
        selectedProvider,
    }: {
        editorialSkills: ReturnType<typeof getSkillPresentation>[];
        preferences: ModelPreferences;
        savePreferences: AiModelsActions["savePreferences"];
        modelProps: ReturnType<typeof useModelChoices>["modelProps"];
        selectedProvider: (model: string) => AiProvider | undefined;
    }
) {
    const intl = useIntl();
    const [specificModelsOpen, setSpecificModelsOpen] = useState(false);
    const specificModelsContent = useRef<HTMLDivElement>(null);
    const toggleSpecificModels = () => {
        const nextOpen = !specificModelsOpen;
        setSpecificModelsOpen(nextOpen);
        if (nextOpen) {
            const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
            window.setTimeout(
                () => specificModelsContent.current?.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" }),
                reducedMotion ? 0 : 220
            );
        }
    };

    return <div className="mt-6">
        <button
            type="button"
            aria-expanded={specificModelsOpen}
            aria-controls="specific-model-overrides"
            className={"group flex min-h-9 w-full items-center gap-2 text-left text-sm font-semibold " +
                    "hover:text-brand focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"}
            onClick={toggleSpecificModels}
        >
            <span>{intl.formatMessage({ id: "settings.specificModels" })}</span>
            <ChevronDownIcon
                className={"ml-auto size-4 shrink-0 text-brand transition-transform duration-200 motion-reduce:transition-none " +
                            `${specificModelsOpen ? "rotate-180" : ""}`}
            />
        </button>
        <p className="mt-1 text-sm leading-5 text-muted">{intl.formatMessage({ id: "settings.specificModelsHint" })}</p>
        <DisclosureRegion
            ref={specificModelsContent}
            id="specific-model-overrides"
            expanded={specificModelsOpen}
            overflowVisibleWhenExpanded>
            <div className="pt-2">{editorialSkills.map(
                (skill) => (
                    <SettingRow
                        key={skill.id}
                        headingLevel={3}
                        label={skill.name}
                        hint={skill.description}>
                        <ModelAndReasoning
                            model={modelProps(
                                preferences.skillOverrides[skill.id] ?? "",
                                skill.name,
                                (model) => void savePreferences({ ...preferences, skillOverrides: { ...preferences.skillOverrides, [skill.id]: model } }),
                                true
                            )}
                            effort={preferences.skillReasoningEfforts?.[skill.id]}
                            onEffortChange={selectedProvider(preferences.skillOverrides[skill.id] ?? "") === AI_PROVIDER.OPENAI
                                ? (reasoningEffort) => void savePreferences(
                                    { ...preferences, skillReasoningEfforts: { ...preferences.skillReasoningEfforts, [skill.id]: reasoningEffort } }
                                )
                                : undefined} />
                    </SettingRow>
                )
            )}
            </div>
        </DisclosureRegion>
    </div>;
}


function useModelChoices(models: AvailableAiModel[], preferences: ModelPreferences, savePreferences: AiModelsActions["savePreferences"]) {
    const intl = useIntl();
    const favorites = preferences.favoriteModels ?? [];
    const saveFavorites = (favoriteModels: string[]) => void savePreferences({ ...preferences, favoriteModels });
    const modelProps = (value: string, label: string, onChange: (model: string) => void, allowEmpty = false) => ({
        value,
        models,
        favorites,
        allowEmpty,
        disabled: models.length === 0,
        label,
        placeholder:
            models.length === 0
                ? intl.formatMessage({ id: "settings.noModels" })
                : allowEmpty
                    ? intl.formatMessage({ id: "settings.useDefaultModel" })
                    : intl.formatMessage({ id: "settings.chooseModel" }),
        onChange,
        onFavoritesChange: saveFavorites,
    });

    return { modelProps };
}


function DefaultModelSetting(
    {
        preferences,
        modelProps,
        selectedProvider,
        savePreferences,
        onRefreshModels,
    }: {
        preferences: ModelPreferences;
        modelProps: ReturnType<typeof useModelChoices>["modelProps"];
        selectedProvider: (model: string) => AiProvider | undefined;
        savePreferences: AiModelsActions["savePreferences"];
        onRefreshModels: () => void;
    }
) {
    const intl = useIntl();

    return (
        <SettingRow
            headingLevel={3}
            label={intl.formatMessage({ id: "settings.defaultModel" })}
            hint={intl.formatMessage({ id: "settings.defaultModelHint" })}
        >
            <ModelAndReasoning
                model={modelProps(
                    preferences.defaultModel,
                    intl.formatMessage({ id: "settings.model" }),
                    (defaultModel) => void savePreferences({ ...preferences, defaultModel }),
                )}
                effort={preferences.reasoningEffort}
                onEffortChange={
                    selectedProvider(preferences.defaultModel) === AI_PROVIDER.OPENAI
                        ? (reasoningEffort) => void savePreferences({ ...preferences, reasoningEffort })
                        : undefined
                }
            />
            <Button className="mt-3 w-fit" variant="secondary" onClick={onRefreshModels}>
                {intl.formatMessage({ id: "settings.refreshModels" })}
            </Button>
        </SettingRow>
    );
}


function AppModelSetting(
    {
        appModel,
        modelProps,
        selectedProvider,
        saveAppModel,
    }: {
        appModel?: AppModelPreference;
        modelProps: ReturnType<typeof useModelChoices>["modelProps"];
        selectedProvider: (model: string) => AiProvider | undefined;
        saveAppModel: AiModelsActions["saveAppModel"];
    }
) {
    const intl = useIntl();

    return <SettingRow headingLevel={3} label={intl.formatMessage({ id: "settings.appModel" })} hint={intl.formatMessage({ id: "settings.appModelHint" })}>
        <ModelAndReasoning
            model={modelProps(
                appModel?.model ?? "",
                intl.formatMessage({ id: "settings.appModel" }),
                (model) =>
                    void saveAppModel(
                        model
                            ? { model, ...(appModel?.reasoningEffort ? { reasoningEffort: appModel.reasoningEffort } : {}) }
                            : null,
                    ),
                true,
            )}
            effort={appModel?.reasoningEffort}
            onEffortChange={
                selectedProvider(appModel?.model ?? "") === AI_PROVIDER.OPENAI
                    ? (reasoningEffort) => void saveAppModel({ model: appModel?.model ?? "", reasoningEffort })
                    : undefined
            }
        />
    </SettingRow>;
}
