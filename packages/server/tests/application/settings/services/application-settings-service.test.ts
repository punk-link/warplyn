import assert from "node:assert/strict";
import test from "node:test";

import { defaultModelExecutionPolicySettings, getAiModelPreferenceId, resolveModelExecutionPolicy, type AiConnection } from "@skladno/shared";

import { ApplicationSettingsService } from "../../../../src/application/settings/services/application-settings-service.js";
import { normalizeModelPreferences } from "../../../../src/application/settings/contracts/application-settings-normalizers.js";


function createSettingsService(records: Map<string, unknown>, list: (connection: AiConnection) => Promise<string[]> = async () => []) {
    return new ApplicationSettingsService(
        {
            getSetting: (key) => records.has(key) ? { key, value: records.get(key), updatedAt: "now" } : undefined,
            saveSetting: (key, value) => {
                records.set(key, value);
                return { key, value, updatedAt: "now" };
            },
        },
        { read: async () => ({}) },
        { list },
        () => "new-connection",
    );
}


test(
    "allows more than one connection to use the same environment-variable key",
    () => {
        const records = new Map<string, unknown>();
        const settings = createSettingsService(records);

        settings.createAiConnection({ provider: "openai", label: "OpenAI", environmentVariableName: "AI_API_KEY" });
        settings.createAiConnection({ provider: "opencode", label: "OpenCode Zen", environmentVariableName: "AI_API_KEY" });

        const connections = records.get("application-ai-connections") as { connections: { provider: string; credentialSource: { environmentVariableName: string } }[] };
        assert.deepEqual(connections.connections.map((connection) => [connection.provider, connection.credentialSource.environmentVariableName]), [["openai", "AI_API_KEY"], ["opencode", "AI_API_KEY"]]);
    }
);


test(
    "migrates legacy model preferences to a connection-bound selection",
    async () => {
        const records = new Map<string, unknown>(
            [
                [
                    "application-ai-connections",
                    {
                        connections: [
                            {
                                id: "openai",
                                provider: "openai",
                                label: "OpenAI",
                                credentialSource: { kind: "environment-variable", environmentVariableName: "OPENAI_API_KEY" },
                                status: "connected"
                            },
                            {
                                id: "anthropic",
                                provider: "anthropic",
                                label: "Anthropic",
                                credentialSource: { kind: "environment-variable", environmentVariableName: "ANTHROPIC_API_KEY" },
                                status: "connected"
                            },
                        ],
                        activeConnectionId: "openai",
                    }
                ],
                ["application-model-preferences", { defaultModel: "gpt-5.6", textGenerationModel: "gpt-5.6-mini", textGenerationReasoningEffort: "low", skillOverrides: { talking_points: "gpt-5.6-mini" } }],
            ]
        );
        const settings = createSettingsService(records);

        assert.equal((await settings.getSnapshot()).modelPreferences.defaultModel, getAiModelPreferenceId("openai", "gpt-5.6"));
        assert.deepEqual(records.get("application-model-preferences"), { defaultModel: getAiModelPreferenceId("openai", "gpt-5.6"), skillOverrides: { talking_points: getAiModelPreferenceId("openai", "gpt-5.6-mini") } });
        assert.deepEqual(records.get("application-app-model"), { model: getAiModelPreferenceId("openai", "gpt-5.6-mini"), reasoningEffort: "low" });
    }
);

test(
    "model preferences retain custom Skill IDs and ignore old operation overrides",
    () => {
        const currentModel = getAiModelPreferenceId("openai", "current-model");
        const preferences = normalizeModelPreferences(
            {
                skillOverrides: { "custom-review": currentModel, narrative_draft: currentModel, "../invalid": "old-model" },
                operationOverrides: { translation: "old-translation-model" },
            }
        );

        assert.deepEqual(preferences.skillOverrides, { "custom-review": currentModel, narrative_draft: currentModel });
    }
);


test(
    "returns models from every active connection and preserves their route",
    async () => {
        const records = new Map<string, unknown>(
            [
                [
                    "application-ai-connections",
                    {
                        connections: [
                            {
                                id: "openai",
                                provider: "openai",
                                label: "OpenAI",
                                credentialSource: { kind: "environment-variable", environmentVariableName: "OPENAI_API_KEY" },
                                active: true,
                                status: "connected"
                            },
                            {
                                id: "zen",
                                provider: "opencode",
                                label: "OpenCode Zen",
                                credentialSource: { kind: "environment-variable", environmentVariableName: "OPENCODE_API_KEY" },
                                active: true,
                                status: "connected"
                            },
                            {
                                id: "paused",
                                provider: "anthropic",
                                label: "Anthropic",
                                credentialSource: { kind: "environment-variable", environmentVariableName: "ANTHROPIC_API_KEY" },
                                active: false,
                                status: "connected"
                            },
                        ]
                    }
                ]
            ]
        );
        const settings = createSettingsService(records, async (connection: AiConnection) => connection.id === "openai" ? ["gpt-5.6"] : ["claude-sonnet"]);

        assert.deepEqual(
            await settings.listAiModels(),
            [
                { id: getAiModelPreferenceId("openai", "gpt-5.6"), model: "gpt-5.6", connectionId: "openai", provider: "openai" },
                { id: getAiModelPreferenceId("zen", "claude-sonnet"), model: "claude-sonnet", connectionId: "zen", provider: "opencode" },
            ]
        );
    }
);


// Product scenario: settings.model-execution-policy
test(
    "model execution policy persists defaults and connection overrides with inherit reset",
    async () => {
        const records = new Map<string, unknown>(
            [
                [
                    "application-ai-connections",
                    {
                        connections: [
                            {
                                id: "openai",
                                provider: "openai",
                                label: "OpenAI",
                                credentialSource: { kind: "environment-variable", environmentVariableName: "OPENAI_API_KEY" },
                                status: "connected",
                            },
                        ]
                    }
                ]
            ]
        );
        const settings = createSettingsService(records);
        const legacySnapshot = await settings.getSnapshot();
        assert.deepEqual(legacySnapshot.modelExecutionPolicy, defaultModelExecutionPolicySettings);

        const custom = {
            defaults: { ...defaultModelExecutionPolicySettings.defaults, firstTokenTimeoutMs: null, maxRetries: 3, maxRetryAfterMs: 10_000 },
            connectionOverrides: { openai: { firstTokenTimeoutMs: 20_000, maxRetries: 0 } },
        };
        settings.updateModelExecutionPolicy(custom);
        const snapshot = await settings.getSnapshot();
        assert.deepEqual(
            resolveModelExecutionPolicy(snapshot.modelExecutionPolicy, "openai"),
            {
                ...custom.defaults,
                firstTokenTimeoutMs: 20_000,
                maxRetries: 0,
            }
        );
        assert.deepEqual(records.get("application-model-execution-policy"), custom);

        settings.updateModelExecutionPolicy({ ...custom, connectionOverrides: {} });
        assert.deepEqual(resolveModelExecutionPolicy((await settings.getSnapshot()).modelExecutionPolicy, "openai"), custom.defaults);
    }
);


test(
    "model execution policy rejects invalid bounds and unknown connections",
    () => {
        const settings = createSettingsService(
            new Map(
                [
                    [
                        "application-ai-connections",
                        {
                            connections: [
                                {
                                    id: "openai",
                                    provider: "openai",
                                    label: "OpenAI",
                                    credentialSource: { kind: "environment-variable", environmentVariableName: "OPENAI_API_KEY" },
                                    status: "connected",
                                },
                            ]
                        }
                    ]
                ]
            )
        );
        const valid = defaultModelExecutionPolicySettings;

        for (const input of [
            { ...valid, defaults: { ...valid.defaults, firstTokenTimeoutMs: 600_001 } },
            { ...valid, defaults: { ...valid.defaults, maxRetries: 6 } },
            { ...valid, defaults: { ...valid.defaults, maxRetryAfterMs: -1 } },
            { ...valid, connectionOverrides: { missing: { maxRetries: 2 } } },
        ]) {
            assert.throws(
                () => settings.updateModelExecutionPolicy(input),
                (error) =>
                    Boolean(error && typeof error === "object" && "code" in error && error.code === "invalid_request")
            );
        }
    }
);


test(
    "deleting a connection removes its model execution override",
    () => {
        const records = new Map<string, unknown>(
            [
                [
                    "application-ai-connections",
                    {
                        connections: [
                            {
                                id: "openai",
                                provider: "openai",
                                label: "OpenAI",
                                credentialSource: { kind: "environment-variable", environmentVariableName: "OPENAI_API_KEY" },
                                status: "connected",
                            }
                        ]
                    }
                ],
                [
                    "application-model-execution-policy",
                    {
                        ...defaultModelExecutionPolicySettings,
                        connectionOverrides: { openai: { maxRetries: 0 } },
                    }
                ],
            ]
        );
        const settings = createSettingsService(records);

        settings.deleteAiConnection("openai");

        assert.deepEqual(records.get("application-model-execution-policy"), defaultModelExecutionPolicySettings);
    }
);
