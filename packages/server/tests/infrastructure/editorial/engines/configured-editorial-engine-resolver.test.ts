import assert from "node:assert/strict";
import test from "node:test";
import { defaultModelExecutionPolicy, getAiModelPreferenceId } from "@skladno/shared";

import { ConfiguredModelResolver, resolveAppModelConfiguration } from "../../../../src/infrastructure/composition/configured-model-resolver.js";
import type { ServerConfig } from "../../../../src/contracts/server-config.js";


test(
    "app work prefers its dedicated model and otherwise falls back to the default",
    () => {
        assert.deepEqual(resolveAppModelConfiguration({ model: "app", reasoningEffort: "high" }, { defaultModel: "default" }, "configured"), { model: "app", reasoningEffort: "high" });
        assert.deepEqual(resolveAppModelConfiguration(undefined, { defaultModel: "default" }, "configured"), { model: "default" });
        assert.deepEqual(resolveAppModelConfiguration(undefined, undefined, "configured"), { model: "configured" });
    }
);


test(
    "Shorten text uses its own model override without changing Flow",
    () => {
        const resolver = new ConfiguredModelResolver(
            { host: "127.0.0.1", port: 8787, webOrigin: "http://localhost:5173", databasePath: "unused", aiApiKey: "test-key", aiModel: "gpt-5.6", aiSessionContinuationEnabled: false },
            {
                getSetting: (key) => key === "application-model-preferences" ? { key, updatedAt: "now", value: { defaultModel: "gpt-5.6", skillOverrides: { concise_rewrite: "gpt-5.6-mini" } } } : undefined,
                saveSetting: () => ({ key: "", value: undefined, updatedAt: "now" }),
            },
        );
        assert.equal(resolver.resolve("flow_revision", "concise_rewrite")?.continuationScope?.model, "gpt-5.6-mini");
        assert.equal(resolver.resolveAssistant("flow_revision", "concise_rewrite")?.continuationScope?.model, "gpt-5.6-mini");
        assert.equal(resolver.resolve("flow_revision")?.continuationScope?.model, "gpt-5.6");
    }
);


test(
    "resolves the active connection's provider and isolated model preference",
    () => {
        const resolver = new ConfiguredModelResolver(
        { host: "127.0.0.1", port: 8787, webOrigin: "http://localhost:5173", databasePath: "unused", aiApiKey: undefined, aiModel: "gpt-5.6", aiSessionContinuationEnabled: true } satisfies ServerConfig,
        {
            getSetting: (key) => key === "application-ai-connections"
                ? { key, updatedAt: "now", value: { connections: [{ id: "anthropic", provider: "anthropic", label: "Claude", credentialSource: { kind: "environment-variable", environmentVariableName: "ANTHROPIC_API_KEY" }, status: "connected" }], activeConnectionId: "anthropic" } }
                : { key, updatedAt: "now", value: { byConnection: { anthropic: { defaultModel: "claude-sonnet", skillOverrides: {} } } } },
            saveSetting: () => ({ key: "", value: undefined, updatedAt: "now" }),
        },
        );
        const original = process.env.ANTHROPIC_API_KEY;
        process.env.ANTHROPIC_API_KEY = "test-key";
        try {
            assert.deepEqual(resolver.resolveAssistant()?.continuationScope, { connectionId: "anthropic", provider: "anthropic", model: "claude-sonnet" });
        } finally {
            if (original === undefined)
                delete process.env.ANTHROPIC_API_KEY;
            else
                process.env.ANTHROPIC_API_KEY = original;
        }
    }
);


test(
    "routes a selected model through the active connection that supplied it",
    () => {
        const resolver = new ConfiguredModelResolver(
        { host: "127.0.0.1", port: 8787, webOrigin: "http://localhost:5173", databasePath: "unused", aiApiKey: undefined, aiModel: "gpt-5.6", aiSessionContinuationEnabled: true } satisfies ServerConfig,
        {
            getSetting: (key) => key === "application-ai-connections"
                ? {
                    key,
                    updatedAt: "now",
                    value: {
                        connections: [
                            { id: "openai", provider: "openai", label: "OpenAI", credentialSource: { kind: "environment-variable", environmentVariableName: "OPENAI_API_KEY" }, active: true, status: "connected" },
                            { id: "zen", provider: "opencode", label: "OpenCode Zen", credentialSource: { kind: "environment-variable", environmentVariableName: "OPENCODE_API_KEY" }, active: true, status: "connected" },
                        ]
                    }
                }
                : { key, updatedAt: "now", value: { defaultModel: getAiModelPreferenceId("zen", "claude-sonnet"), skillOverrides: {} } },
            saveSetting: () => ({ key: "", value: undefined, updatedAt: "now" }),
        },
        );
        const original = process.env.OPENCODE_API_KEY;
        process.env.OPENCODE_API_KEY = "test-key";
        try {
            assert.deepEqual(resolver.resolve("flow_revision")?.continuationScope, { connectionId: "zen", provider: "opencode", model: "claude-sonnet" });
        } finally {
            if (original === undefined)
                delete process.env.OPENCODE_API_KEY;
            else
                process.env.OPENCODE_API_KEY = original;
        }
    }
);


// Product scenario: editorial-workflows.assistant-request-recovery
test(
    "model calls inherit policy from the selected model connection",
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
                                active: true,
                                status: "connected",
                            },
                            {
                                id: "zen",
                                provider: "opencode",
                                label: "OpenCode Zen",
                                credentialSource: { kind: "environment-variable", environmentVariableName: "OPENCODE_API_KEY" },
                                active: true,
                                status: "connected",
                            },
                        ]
                    }
                ],
                ["application-model-preferences", { defaultModel: getAiModelPreferenceId("zen", "claude-sonnet"), skillOverrides: {} }],
                [
                    "application-model-execution-policy",
                    {
                        defaults: { ...defaultModelExecutionPolicy, maxRetries: 1 },
                        connectionOverrides: { openai: { maxRetries: 0 }, zen: { firstTokenTimeoutMs: null, maxRetries: 2 } },
                    }
                ],
            ]
        );
        const resolver = new ConfiguredModelResolver(
        {
            host: "127.0.0.1",
            port: 8787,
            webOrigin: "http://localhost:5173",
            databasePath: "unused",
            aiApiKey: undefined,
            aiModel: "gpt-5.6",
            aiSessionContinuationEnabled: false,
        } satisfies ServerConfig,
        {
            getSetting: (key) => records.has(key) ? { key, updatedAt: "now", value: records.get(key) } : undefined,
            saveSetting: () => ({ key: "", value: undefined, updatedAt: "now" }),
        },
        );
        const original = process.env.OPENCODE_API_KEY;
        process.env.OPENCODE_API_KEY = "test-key";
        try {
            const editorial = resolver.resolve("flow_revision") as unknown as { options: { executionPolicy: unknown } };
            const assistant = resolver.resolveAssistant("flow_revision") as unknown as { options: { executionPolicy: unknown } };
            assert.deepEqual(editorial.options.executionPolicy, { ...defaultModelExecutionPolicy, firstTokenTimeoutMs: null, maxRetries: 2 });
            assert.deepEqual(assistant.options.executionPolicy, { ...defaultModelExecutionPolicy, firstTokenTimeoutMs: null, maxRetries: 2 });
        } finally {
            if (original === undefined)
                delete process.env.OPENCODE_API_KEY;
            else
                process.env.OPENCODE_API_KEY = original;
        }
    }
);
