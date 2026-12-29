import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { createTelemetryDelivery } from "../../../src/infrastructure/telemetry/delivery/create-telemetry-delivery.js";
import { createTelemetryOwner } from "../../../src/infrastructure/telemetry/telemetry-owner.js";
import { registerDesktopTelemetryAdapter } from "../../../src/presentation/telemetry/desktop-telemetry.js";

test(
    "telemetry IPC rejects unauthorized senders and unknown properties",
    async () => {
        const root = mkdtempSync(join(tmpdir(), "skladno-telemetry-ipc-test-"));
        let handler: ((event: { sender: unknown }, input: unknown) => Promise<unknown>) | undefined;
        const owner = createTelemetryOwner(
            {
                runtimePath: join(root, "runtime-settings.json"),
                delivery: createTelemetryDelivery({ packaged: true, appVersion: "0.1.0", delivery: { endpoint: "https://us.i.posthog.com/batch", projectKey: "test" }, environment: { fetch: async () => new Response(null, { status: 200 }) } }),
            }
        );
        registerDesktopTelemetryAdapter(
            {
                ipcMain: {
                    handle: (_channel: string, listener: (event: { sender: unknown }, input: unknown) => Promise<unknown>) => {
                        handler = listener;
                    }
                } as never,
                isAuthorizedSender: (event) => event.sender === "trusted",
                telemetry: owner,
            }
        );
        try {
            assert.deepEqual(await handler?.({ sender: "other" }, { method: "getConsent" }), { ok: false, error: "invalid_request" });
            assert.deepEqual(await handler?.({ sender: "trusted" }, { method: "capture", event: { kind: "proposal_reviewed", decision: "accepted", articleId: "private" } }), { ok: false, error: "invalid_request" });
            assert.deepEqual(
                await handler?.(
                    { sender: "trusted" },
                    {
                        method: "capture",
                        event: {
                            kind: "ai_stage_finished",
                            stage: "assistant_step",
                            outcome: "failed",
                            elapsedMs: 1,
                            operationId: "6f5592a1-831d-4d66-aad0-21f31f104732",
                        }
                    }
                ),
                { ok: false, error: "invalid_request" }
            );
            assert.equal((await handler?.({ sender: "trusted" }, { method: "beginCapture" }) as { value: unknown }).value, undefined);
            const result = await handler?.({ sender: "trusted" }, { method: "setConsent", enabled: true }) as { ok: boolean; value: { enabled: boolean; supported: boolean; installationId?: string } };
            const assistant = { outcome: "step_exhaustion", artifact: "none", durationMs: 300, stepCount: 6, stepDurationMs: 250, discoveryMisses: 6 };
            const event = { kind: "ai_operation_finished", operation: "assistant", outcome: "failed", elapsedMs: 310, assistant };
            assert.deepEqual(await handler?.({ sender: "trusted" }, { method: "capture", event }), { ok: false, error: "invalid_request" });
            assert.equal(result.ok, true);
            assert.equal(result.value.enabled, true);
            assert.equal(result.value.supported, true);
            assert.equal(typeof result.value.installationId, "string");
            assert.equal(typeof (await handler?.({ sender: "trusted" }, { method: "beginCapture" }) as { value: unknown }).value, "number");
        } finally {
            owner.dispose();
            rmSync(root, { recursive: true, force: true });
        }
    }
);
