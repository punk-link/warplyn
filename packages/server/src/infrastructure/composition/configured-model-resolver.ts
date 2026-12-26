import { AI_PROVIDER,
    EDITORIAL_OPERATION,
    editorialOperationSkillMap,
    normalizeModelExecutionPolicySettings,
    parseAiModelPreferenceId,
    resolveModelExecutionPolicy,
    type AiConnection,
    type AiProvider,
    type AppModelPreference,
    type EditorialOperation,
    type ModelPreferences,
    type ModelExecutionPolicy,
    type ReasoningEffort } from "@skladno/shared";

import type { ApplicationModelResolver } from "../../application/application-model-resolver.js";
import { AiSdkAssistantAgent } from "../assistant/ai-sdk-assistant-agent.js";
import type { AssistantAgent } from "../../application/assistant/agent/ports/assistant-agent.js";
import type { EditorialEngine } from "../../application/editorial/engine/ports/editorial-engine.js";
import type { SettingsStore } from "../../application/settings/ports/settings-store.js";
import type { ServerConfig } from "../../contracts/server-config.js";
import { createEditorialEngine } from "../editorial/engines/create-editorial-engine.js";
import { AiSdkProposalSummaryGeneratorAdapter } from "../editorial/adapters/metadata/ai-sdk-proposal-summary-generator-adapter.js";
import { ArticleTitleGenerator } from "../editorial/adapters/metadata/article-title-generator.js";
import { AiSdkStructuredModelExecutor } from "../model-execution/invocation/ai-sdk-structured-model-executor.js";
import { AiSdkRevisionDescriptionGeneratorAdapter } from "../editorial/adapters/metadata/ai-sdk-revision-description-generator-adapter.js";
import { AiSdkAssistantActionIntentVerifier } from "../assistant/ai-sdk-assistant-action-intent-verifier.js";
import type { CredentialStore } from "../../application/settings/connections/ports/credential-store.js";
import { createProviderModel } from "../editorial/adapters/providers/provider-model.js";
import { EditorialModelCapabilityPolicy } from "../editorial/policies/editorial-model-capability-policy.js";
import { getSupportingTextProviderOptions } from "../model-execution/providers/ai-sdk-provider.js";
import type { TelemetryCaptureSource } from "@skladno/shared";


interface ResolvedConnection {
    apiKey: string;
    provider: AiProvider;
    connectionId: string;
    preferences: ModelPreferences;
    executionPolicy: ModelExecutionPolicy;
}


export function resolveAppModelConfiguration(
    appModel: AppModelPreference | undefined,
    preferences: Partial<ModelPreferences> | undefined,
    fallback: string
): { model: string; reasoningEffort?: ReasoningEffort } {
    return {
        model: appModel?.model || preferences?.defaultModel || fallback,
        ...(appModel?.reasoningEffort ? { reasoningEffort: appModel.reasoningEffort } : {}),
    };
}


export class ConfiguredModelResolver implements ApplicationModelResolver {
    private readonly modelCapabilities = new EditorialModelCapabilityPolicy();


    constructor(
        private readonly config: ServerConfig,
        private readonly settings: SettingsStore,
        private readonly credentialStore?: CredentialStore,
        private readonly telemetry?: TelemetryCaptureSource,
    ) { }


    resolve(operation: EditorialOperation, assistantSkillId?: string): EditorialEngine | undefined {
        const skillId = assistantSkillId ?? editorialOperationSkillMap[operation];
        const preferences = this.resolvePreferences();
        const connection = this.resolveModel((skillId ? preferences.skillOverrides[skillId] : undefined) || preferences.defaultModel || this.config.aiModel);
        if (!connection)
            return undefined;

        const model = connection.model;
        const reasoningEffort = skillId ? connection.preferences.skillReasoningEfforts?.[skillId] : connection.preferences.reasoningEffort;
        if (!this.modelCapabilities.supportsOperation(connection.provider, model, operation))
            return undefined;

        const matchConfiguration = operation === EDITORIAL_OPERATION.FACT_CHECK ? this.resolveAppModelConnection() : undefined;

        return createEditorialEngine(
            {
                ...connection,
                telemetry: this.telemetry,
                model,
                storeResponses: this.config.aiSessionContinuationEnabled,
                sourcedResearch: this.modelCapabilities.getCapabilities(connection.provider, model).sourcedResearch,
                ...(matchConfiguration ? {
                    matchModel: createProviderModel(matchConfiguration),
                    matchExecutionPolicy: matchConfiguration.executionPolicy,
                } : {}),
                ...(reasoningEffort ? { reasoningEffort } : {})
            }
        );
    }


    resolveAssistant(operation?: EditorialOperation, assistantSkillId?: string): AssistantAgent | undefined {
        const configuration = this.resolveAssistantConfiguration(operation, assistantSkillId);
        if (!configuration)
            return undefined;

        return new AiSdkAssistantAgent(
            {
                ...configuration,
                languageModel: createProviderModel(configuration),
                telemetry: this.telemetry,
                storeResponses: this.config.aiSessionContinuationEnabled,
                continuationScope: {
                    connectionId: configuration.connectionId,
                    provider: configuration.provider,
                    model: configuration.model,
                },
            }
        );
    }


    resolveProposalSummaryGenerator() {
        const configuration = this.resolveAppModelConnection();
        if (!configuration)
            return undefined;

        return new AiSdkProposalSummaryGeneratorAdapter(
            createProviderModel(configuration),
            getSupportingTextProviderOptions(
                configuration.provider,
                configuration.reasoningEffort
            ),
            undefined,
            undefined,
            configuration.executionPolicy
        );
    }


    private resolveAssistantConfiguration(operation?: EditorialOperation, assistantSkillId?: string) {
        if (!operation)
            return this.resolveAppModelConnection();

        const skillId = assistantSkillId ?? editorialOperationSkillMap[operation];
        const preferences = this.resolvePreferences();
        const preference = (skillId ? preferences.skillOverrides[skillId] : undefined) || preferences.defaultModel || this.config.aiModel;
        const connection = this.resolveModel(preference);
        if (!connection || !this.modelCapabilities.supportsOperation(connection.provider, connection.model, operation))
            return undefined;

        const reasoningEffort = skillId ? connection.preferences.skillReasoningEfforts?.[skillId] : connection.preferences.reasoningEffort;

        return { ...connection, reasoningEffort };
    }


    resolveArticleTitleGenerator() {
        const configuration = this.resolveAppModelConnection();
        if (!configuration)
            return undefined;

        const model = createProviderModel(configuration);
        const options = getSupportingTextProviderOptions(configuration.provider, configuration.reasoningEffort);

        return new ArticleTitleGenerator(new AiSdkStructuredModelExecutor(model, options, undefined, configuration.executionPolicy));
    }


    resolveRevisionDescriptionGenerator() {
        const configuration = this.resolveAppModelConnection();
        if (!configuration)
            return undefined;

        return new AiSdkRevisionDescriptionGeneratorAdapter(
            createProviderModel(configuration),
            getSupportingTextProviderOptions(
                configuration.provider,
                configuration.reasoningEffort
            ),
            undefined,
            undefined,
            configuration.executionPolicy
        );
    }


    resolveAssistantActionIntentVerifier() {
        const configuration = this.resolveAppModelConnection();
        return configuration
            ? new AiSdkAssistantActionIntentVerifier(
                createProviderModel(configuration),
                getSupportingTextProviderOptions(configuration.provider, configuration.reasoningEffort),
                this.telemetry,
                undefined,
                configuration.executionPolicy
            )
            : undefined;
    }


    private resolveAppModelConnection(): (ResolvedConnection & { model: string; reasoningEffort?: ReasoningEffort }) | undefined {
        const preferences = this.resolvePreferences();
        const appModelRecord = this.settings.getSetting("application-app-model");
        const savedAppModel = appModelRecord?.value as AppModelPreference | undefined;
        const legacyPreferences = this.settings.getSetting("application-model-preferences")?.value as
            { appModel?: AppModelPreference } | undefined;
        const legacyAppModel = appModelRecord ? undefined : legacyPreferences?.appModel;
        const configuration = resolveAppModelConfiguration(savedAppModel ?? legacyAppModel, preferences, this.config.aiModel);
        const connection = this.resolveModel(configuration.model);
        if (!connection)
            return undefined;

        return { ...connection, model: connection.model, ...(configuration.reasoningEffort ? { reasoningEffort: configuration.reasoningEffort } : {}) };
    }


    private resolvePreferences(): ModelPreferences {
        const saved = this.settings.getSetting("application-ai-connections")?.value as
            { connections?: AiConnection[]; activeConnectionId?: string } | undefined;
        const rawPreferences = this.settings.getSetting("application-model-preferences")?.value;
        const byConnection = rawPreferences && typeof rawPreferences === "object" && !Array.isArray(rawPreferences)
            ? (rawPreferences as { byConnection?: unknown }).byConnection
            : undefined;
        const preferences = saved?.activeConnectionId && byConnection && typeof byConnection === "object" && !Array.isArray(byConnection)
            ? (byConnection as Record<string, ModelPreferences>)[saved.activeConnectionId] ?? { defaultModel: "", skillOverrides: {} }
            : rawPreferences as Partial<ModelPreferences> | undefined;

        return { defaultModel: "", skillOverrides: {}, ...preferences };
    }


    private resolveModel(preference: string): (ResolvedConnection & { model: string }) | undefined {
        const saved = this.settings.getSetting("application-ai-connections")?.value as
            { connections?: AiConnection[]; activeConnectionId?: string } | undefined;
        const selected = parseAiModelPreferenceId(preference);
        if (!selected)
            return this.resolveLegacyModel(preference, saved);

        const connection = saved?.connections?.find((item) => item.id === selected.connectionId && item.active !== false);
        const apiKey = connection ? this.connectionApiKey(connection) : undefined;
        if (!connection || !apiKey)
            return undefined;

        return {
            apiKey,
            provider: connection.provider,
            connectionId: connection.id,
            preferences: this.resolvePreferences(),
            executionPolicy: this.resolveExecutionPolicy(connection.id),
            model: selected.model,
        };
    }


    private resolveLegacyModel(
        preference: string,
        saved: { connections?: AiConnection[]; activeConnectionId?: string } | undefined
    ): (ResolvedConnection & { model: string }) | undefined {
        const connection = saved?.connections?.find((item) => item.id === saved.activeConnectionId && item.active !== false);
        const apiKey = connection ? this.connectionApiKey(connection) : this.config.aiApiKey;
        if (!apiKey)
            return undefined;

        return {
            apiKey,
            provider: connection?.provider ?? AI_PROVIDER.OPENAI,
            connectionId: connection?.id ?? "environment",
            preferences: this.resolvePreferences(),
            executionPolicy: this.resolveExecutionPolicy(connection?.id),
            model: preference || this.config.aiModel
        };
    }


    private resolveExecutionPolicy(connectionId?: string): ModelExecutionPolicy {
        const settings = normalizeModelExecutionPolicySettings(this.settings.getSetting("application-model-execution-policy")?.value);
        return resolveModelExecutionPolicy(settings, connectionId);
    }


    private connectionApiKey(connection: AiConnection): string | undefined {
        return connection.credentialSource.kind === "environment-variable"
            ? process.env[connection.credentialSource.environmentVariableName]
            : this.credentialStore?.get(connection.id);
    }
}
