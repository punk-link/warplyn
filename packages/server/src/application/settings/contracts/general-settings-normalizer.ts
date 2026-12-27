import {
    APPLICATION_ERROR, defaultGeneralSettings, defaultInterfaceLocale, INTERFACE_LOCALE, isAssistantSendMode,
    isDateFormatPreference, isThemePreference, isTimeFormatPreference, isTimeZonePreference, type GeneralSettings,
} from "@skladno/shared";

import { failure, success, type ApplicationResult } from "../../errors/application-result.js";
import { unwrapApplicationResult } from "../../errors/unwrap-application-result.js";


function isAssistantRequestTimeout(value: unknown): value is GeneralSettings["assistantRequestTimeoutMinutes"] {
    return value === "unlimited" || (typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= 30);
}


function hasInvalidGeneralPreferences(candidate: Partial<GeneralSettings>): boolean {
    return hasInvalidDisplayPreferences(candidate) || hasInvalidDatePreferences(candidate) || hasInvalidAssistantPreferences(candidate);
}


function hasInvalidDisplayPreferences(candidate: Partial<GeneralSettings>): boolean {
    return (candidate.theme !== undefined && !isThemePreference(candidate.theme)) ||
        (candidate.animationsEnabled !== undefined && typeof candidate.animationsEnabled !== "boolean") ||
        (candidate.showExecutionProgress !== undefined && typeof candidate.showExecutionProgress !== "boolean") ||
        (candidate.showProposalDiffStripes !== undefined && typeof candidate.showProposalDiffStripes !== "boolean");
}


function hasInvalidDatePreferences(candidate: Partial<GeneralSettings>): boolean {
    return (candidate.dateFormat !== undefined && !isDateFormatPreference(candidate.dateFormat)) ||
        (candidate.timeFormat !== undefined && !isTimeFormatPreference(candidate.timeFormat)) ||
        (candidate.timeZone !== undefined && !isTimeZonePreference(candidate.timeZone));
}


function hasInvalidAssistantPreferences(candidate: Partial<GeneralSettings>): boolean {
    return (candidate.assistantSendMode !== undefined && !isAssistantSendMode(candidate.assistantSendMode)) ||
        (candidate.defaultAssistantEditMode !== undefined &&
            candidate.defaultAssistantEditMode !== "review" && candidate.defaultAssistantEditMode !== "direct") ||
        (candidate.assistantRequestTimeoutMinutes !== undefined && !isAssistantRequestTimeout(candidate.assistantRequestTimeoutMinutes));
}


function normalizeTranslationLanguages(candidate: Partial<GeneralSettings>): string[] {
    if (!Array.isArray(candidate.defaultTranslationLanguages))
        return [];

    return [
        ...new Set(
            candidate.defaultTranslationLanguages.filter(
                (language): language is string => typeof language === "string" &&
        language !== candidate.defaultArticleLanguage
            )
        )
    ];
}


function normalizeGeneralPreferences(candidate: Partial<GeneralSettings>): Pick<GeneralSettings,
    "theme" | "interfaceLocale" | "dateFormat" | "timeFormat" | "timeZone"
    | "assistantSendMode" | "defaultAssistantEditMode" | "assistantRequestTimeoutMinutes"> {
    return {
        theme: isThemePreference(candidate.theme) ? candidate.theme : defaultGeneralSettings.theme,
        interfaceLocale: Object.values(INTERFACE_LOCALE).find((locale) => locale === candidate.interfaceLocale) ?? defaultInterfaceLocale,
        dateFormat: isDateFormatPreference(candidate.dateFormat) ? candidate.dateFormat : defaultGeneralSettings.dateFormat,
        timeFormat: isTimeFormatPreference(candidate.timeFormat) ? candidate.timeFormat : defaultGeneralSettings.timeFormat,
        timeZone: isTimeZonePreference(candidate.timeZone) ? candidate.timeZone : defaultGeneralSettings.timeZone,
        assistantSendMode: isAssistantSendMode(candidate.assistantSendMode) ? candidate.assistantSendMode : defaultGeneralSettings.assistantSendMode,
        defaultAssistantEditMode: candidate.defaultAssistantEditMode === "direct" ? "direct" : "review",
        assistantRequestTimeoutMinutes: isAssistantRequestTimeout(candidate.assistantRequestTimeoutMinutes)
            ? candidate.assistantRequestTimeoutMinutes : defaultGeneralSettings.assistantRequestTimeoutMinutes,
    };
}


export function normalizeGeneralSettings(value: unknown, rejectInvalidPreferences = false): GeneralSettings {
    return unwrapApplicationResult(prepareGeneralSettings(value, rejectInvalidPreferences));
}


export function prepareGeneralSettings(value: unknown, rejectInvalidPreferences = true): ApplicationResult<GeneralSettings> {
    const candidate = value && typeof value === "object" ? value as Partial<GeneralSettings> : {};
    if (rejectInvalidPreferences && hasInvalidGeneralPreferences(candidate))
        return failure(APPLICATION_ERROR.INVALID_REQUEST);

    return success(
        {
            ...defaultGeneralSettings,
            ...candidate,
            ...normalizeGeneralPreferences(candidate),
            animationsEnabled: typeof candidate.animationsEnabled === "boolean" ? candidate.animationsEnabled : true,
            showExecutionProgress: typeof candidate.showExecutionProgress === "boolean" ? candidate.showExecutionProgress : true,
            showProposalDiffStripes: typeof candidate.showProposalDiffStripes === "boolean" ? candidate.showProposalDiffStripes : false,
            defaultTranslationLanguages: normalizeTranslationLanguages(candidate),
        }
    );
}
