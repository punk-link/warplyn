import {
    APPLICATION_ERROR, getAiModelPreferenceId, defaultGeneralSettings, defaultInterfaceLocale, findKeyBindingConflict,
    INTERFACE_LOCALE, isAiProvider, isAssistantSendMode, isDateFormatPreference, isKeyBindingCommandId, isThemePreference,
    isTimeFormatPreference, isTimeZonePreference, KEY_BINDING_COMMAND, normalizeKeyBinding, parseAiModelPreferenceId,
    resolveKeyBindings, type AiConnection, type AppModelPreference, type BackupPolicy, type GeneralSettings,
    type KeyBindingOverrides, type ModelPreferences,
} from "@skladno/shared";

import { failure, success, type ApplicationResult } from "../../errors/application-result.js";
import { unwrapApplicationResult } from "../../errors/unwrap-application-result.js";


function isAssistantRequestTimeout(value: unknown): value is GeneralSettings["assistantRequestTimeoutMinutes"] {
    return value === "unlimited" || (typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= 30);
}


function hasInvalidGeneralPreferences(candidate: Partial<GeneralSettings>): boolean {
    return (candidate.theme !== undefined && !isThemePreference(candidate.theme)) ||
        (candidate.animationsEnabled !== undefined && typeof candidate.animationsEnabled !== "boolean") ||
        (candidate.showExecutionProgress !== undefined && typeof candidate.showExecutionProgress !== "boolean") ||
        (candidate.showProposalDiffStripes !== undefined && typeof candidate.showProposalDiffStripes !== "boolean") ||
        (candidate.dateFormat !== undefined && !isDateFormatPreference(candidate.dateFormat)) ||
        (candidate.timeFormat !== undefined && !isTimeFormatPreference(candidate.timeFormat)) ||
        (candidate.timeZone !== undefined && !isTimeZonePreference(candidate.timeZone)) ||
        (candidate.assistantSendMode !== undefined && !isAssistantSendMode(candidate.assistantSendMode)) ||
        (candidate.defaultAssistantEditMode !== undefined &&
            candidate.defaultAssistantEditMode !== "review" && candidate.defaultAssistantEditMode !== "direct") ||
        (candidate.assistantRequestTimeoutMinutes !== undefined && !isAssistantRequestTimeout(candidate.assistantRequestTimeoutMinutes));
}


function normalizeTranslationLanguages(candidate: Partial<GeneralSettings>): string[] {
    if (!Array.isArray(candidate.defaultTranslationLanguages))
        return [];

    return [...new Set(candidate.defaultTranslationLanguages.filter((language): language is string => typeof language === "string" &&
        language !== candidate.defaultArticleLanguage))];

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

    return success({
        ...defaultGeneralSettings,
        ...candidate,
        ...normalizeGeneralPreferences(candidate),
        animationsEnabled: typeof candidate.animationsEnabled === "boolean" ? candidate.animationsEnabled : true,
        showExecutionProgress: typeof candidate.showExecutionProgress === "boolean" ? candidate.showExecutionProgress : true,
        showProposalDiffStripes: typeof candidate.showProposalDiffStripes === "boolean" ? candidate.showProposalDiffStripes : false,
        defaultTranslationLanguages: normalizeTranslationLanguages(candidate),
    });
}


export function normalizeBackupPolicy(value: unknown): BackupPolicy {
    const candidate = value && typeof value === "object" ? value as Partial<BackupPolicy> : {};
    return {
        schedule: candidate.schedule === "daily" ? "daily" : "off",
        retention: candidate.retention?.mode === "unlimited"
            ? { mode: "unlimited" }
            : { mode: "count", count: Math.min(365, Math.max(1, candidate.retention?.mode === "count" ? candidate.retention.count : 7)) },
    };
}


function normalizeCredentialSource(source: unknown, legacyEnvironmentVariableName: unknown): AiConnection["credentialSource"] | undefined {
    if (source && typeof source === "object" && !Array.isArray(source)) {
        const sourceCandidate = source as Record<string, unknown>;
        if (sourceCandidate.kind === "managed")
            return { kind: "managed" };

        if (sourceCandidate.kind === "environment-variable" && typeof sourceCandidate.environmentVariableName === "string")
            return { kind: "environment-variable", environmentVariableName: sourceCandidate.environmentVariableName };
    }

    if (typeof legacyEnvironmentVariableName === "string")
        return { kind: "environment-variable", environmentVariableName: legacyEnvironmentVariableName };

    return undefined;
}


function normalizeAiConnection(value: unknown): AiConnection | undefined {
    if (!value || typeof value !== "object" || Array.isArray(value))
        return undefined;

    const candidate = value as Record<string, unknown>;
    if (!isAiProvider(candidate.provider) || typeof candidate.id !== "string" || typeof candidate.label !== "string")
        return undefined;

    const connection: Omit<AiConnection, "credentialSource"> = {
        id: candidate.id,
        provider: candidate.provider,
        label: candidate.label,
        active: candidate.active !== false,
        status: candidate.status === "connected" || candidate.status === "unavailable" ? candidate.status : "unchecked"
    };
    const credentialSource = normalizeCredentialSource(candidate.credentialSource, candidate.environmentVariableName);

    return credentialSource ? { ...connection, credentialSource } : undefined;
}


export function normalizeAiConnections(value: unknown): { connections: AiConnection[]; activeConnectionId?: string } {
    const candidate = value && typeof value === "object" ? value as { connections?: unknown; activeConnectionId?: unknown } : {};
    const connections = Array.isArray(candidate.connections) ? candidate.connections.flatMap((connection) => {
        const normalized = normalizeAiConnection(connection);
        return normalized ? [normalized] : [];
    }) : [];
    const activeConnectionId = typeof candidate.activeConnectionId === "string" &&
        connections.some((connection) => connection.id === candidate.activeConnectionId) ? candidate.activeConnectionId : connections[0]?.id;

    return { connections, ...(activeConnectionId ? { activeConnectionId } : {}) };
}


export function getEnvironmentVariableName(value: unknown): string {
    return unwrapApplicationResult(prepareEnvironmentVariableName(value));
}


export function prepareEnvironmentVariableName(value: unknown): ApplicationResult<string> {
    const punctuationPattern = /^[A-Z_][A-Z0-9_]*$/;
    if (typeof value !== "string" || !punctuationPattern.test(value))
        return failure(APPLICATION_ERROR.INVALID_ENVIRONMENT_VARIABLE_NAME);

    return success(value);
}


function normalizeModelPreference(value: unknown, legacyConnectionId?: string): string {
    if (typeof value !== "string" || !value.trim())
        return "";

    const normalized = value.trim();
    return parseAiModelPreferenceId(normalized) || !legacyConnectionId
        ? normalized
        : getAiModelPreferenceId(legacyConnectionId, normalized);
}


function normalizeReasoningEffort(value: unknown): AppModelPreference["reasoningEffort"] | undefined {
    if (value === "low" || value === "medium" || value === "high")
        return value;

    return undefined;
}


export function normalizeAppModel(value: unknown, legacyConnectionId?: string): AppModelPreference | undefined {
    const candidate = value && typeof value === "object" && !Array.isArray(value)
        ? value as { model?: unknown; reasoningEffort?: unknown; appModel?: unknown; textGenerationModel?: unknown; textGenerationReasoningEffort?: unknown }
        : {};
    const nested = candidate.appModel && typeof candidate.appModel === "object" && !Array.isArray(candidate.appModel)
        ? candidate.appModel as { model?: unknown; reasoningEffort?: unknown }
        : undefined;
    const model = normalizeModelPreference(nested?.model ?? candidate.model ?? candidate.textGenerationModel, legacyConnectionId);
    const reasoningEffort = normalizeReasoningEffort(nested?.reasoningEffort ?? candidate.reasoningEffort ?? candidate.textGenerationReasoningEffort);
    if (!model)
        return undefined;

    return { model, ...(reasoningEffort ? { reasoningEffort } : {}) };
}


function normalizeSkillOverrides(values: unknown, legacyConnectionId?: string): ModelPreferences["skillOverrides"] {
    return Object.fromEntries(Object.entries(values ?? {}).flatMap(([skill, model]) => {
        const preference = normalizeModelPreference(model, legacyConnectionId);
        const lowercaseIdentifierPattern = /^[a-z][a-z0-9_-]{2,63}$/;
        return lowercaseIdentifierPattern.test(skill) && preference ? [[skill, preference]] : [];
    })) as ModelPreferences["skillOverrides"];
}


function normalizeSkillReasoningEfforts(values: ModelPreferences["skillReasoningEfforts"]): NonNullable<ModelPreferences["skillReasoningEfforts"]> {
    return Object.fromEntries(Object.entries(values ?? {}).flatMap(([skill, effort]) => {
        const lowercaseIdentifierPattern = /^[a-z][a-z0-9_-]{2,63}$/;
        return lowercaseIdentifierPattern.test(skill) && (effort === "low" || effort === "medium" || effort === "high") ? [[skill, effort]] : [];
    })) as NonNullable<ModelPreferences["skillReasoningEfforts"]>;
}


function normalizeFavoriteModels(values: unknown, legacyConnectionId?: string): string[] {
    if (!Array.isArray(values))
        return [];

    return [...new Set(values.map((model) => normalizeModelPreference(model, legacyConnectionId)).filter(Boolean))];
}


export function normalizeModelPreferences(value: unknown, legacyConnectionId?: string): ModelPreferences {
    const candidate = value && typeof value === "object" ? value as Partial<ModelPreferences> : {};
    const skillOverrides = normalizeSkillOverrides(candidate.skillOverrides, legacyConnectionId);
    const reasoningEffort = normalizeReasoningEffort(candidate.reasoningEffort);
    const skillReasoningEfforts = normalizeSkillReasoningEfforts(candidate.skillReasoningEfforts);
    const favoriteModels = normalizeFavoriteModels(candidate.favoriteModels, legacyConnectionId);

    return {
        defaultModel: normalizeModelPreference(candidate.defaultModel, legacyConnectionId),
        ...(reasoningEffort ? { reasoningEffort } : {}),
        skillOverrides,
        ...(Object.keys(skillReasoningEfforts).length > 0 ? { skillReasoningEfforts } : {}),
        ...(favoriteModels.length > 0 ? { favoriteModels } : {}),
    };
}


function invalidKeyBinding(rejectInvalid: boolean): ApplicationResult<KeyBindingOverrides> {
    if (rejectInvalid)
        return failure(APPLICATION_ERROR.INVALID_KEY_BINDING);

    return success({});
}


function normalizeBindingEntry(overrides: KeyBindingOverrides, commandId: string, binding: unknown, rejectInvalid: boolean): ApplicationResult<void> {
    if (commandId === KEY_BINDING_COMMAND.SEND_EDITORIAL_REQUEST)
        return success(undefined);

    if (!isKeyBindingCommandId(commandId)) {
        const result = invalidKeyBinding(rejectInvalid);
        return result.ok ? success(undefined) : result;
    }

    if (binding === null) {
        overrides[commandId] = null;
        return success(undefined);
    }

    const normalized = normalizeKeyBinding(binding);
    if (!normalized) {
        const result = invalidKeyBinding(rejectInvalid);
        return result.ok ? success(undefined) : result;
    }

    overrides[commandId] = normalized;
    return success(undefined);
}


function validateKeyBindingConflicts(overrides: KeyBindingOverrides, rejectInvalid: boolean): ApplicationResult<void> {
    if (!rejectInvalid)
        return success(undefined);

    const conflict = findKeyBindingConflict(resolveKeyBindings(overrides));
    if (conflict)
        return failure(APPLICATION_ERROR.KEY_BINDING_CONFLICT, "invalid", { firstCommandId: conflict[0], secondCommandId: conflict[1] });

    return success(undefined);
}


export function prepareKeyBindingOverrides(value: unknown, rejectInvalid = true): ApplicationResult<KeyBindingOverrides> {
    if (!value || typeof value !== "object" || Array.isArray(value))
        return invalidKeyBinding(rejectInvalid);

    const overrides: KeyBindingOverrides = {};
    for (const [commandId, binding] of Object.entries(value)) {
        const entry = normalizeBindingEntry(overrides, commandId, binding, rejectInvalid);
        if (!entry.ok)
            return entry;
    }

    const conflicts = validateKeyBindingConflicts(overrides, rejectInvalid);
    return conflicts.ok ? success(overrides) : conflicts;
}


export function normalizeStoredKeyBindingOverrides(value: unknown): KeyBindingOverrides {
    return unwrapApplicationResult(prepareKeyBindingOverrides(value, false));
}


export function normalizeRequestedKeyBindingOverrides(value: unknown): KeyBindingOverrides {
    return unwrapApplicationResult(prepareKeyBindingOverrides(value));
}
