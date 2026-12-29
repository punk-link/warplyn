import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { createTelemetryDelivery, readTelemetryDelivery } from "../../../src/infrastructure/telemetry/delivery/create-telemetry-delivery.js";
import { createTelemetryOwner } from "../../../src/infrastructure/telemetry/telemetry-owner.js";

type DeliveryEnvironment = NonNullable<Parameters<typeof createTelemetryDelivery>[0]["environment"]>;


function scheduler() {
    const callbacks = new Map<ReturnType<typeof setTimeout>, () => void>();

    return {
        schedule: (callback: () => void) => {
            const timeout = setTimeout(() => undefined, 60_000);
            callbacks.set(timeout, callback);
            return timeout;
        },
        clear: (timeout: ReturnType<typeof setTimeout>) => {
            clearTimeout(timeout);
            callbacks.delete(timeout);
        },
        async run(): Promise<void> {
            for (const [timeout, callback] of callbacks) {
                callbacks.delete(timeout);
                clearTimeout(timeout);
                callback();
                await new Promise((resolve) => setImmediate(resolve));

                return;
            }

            assert.fail("Expected telemetry delivery to be scheduled.");
        },
        get size() {
            return callbacks.size;
        },
    };
}


test(
    "model limits count only accepted consent-bound captures and reset on opt-out",
    () => {
        const root = mkdtempSync(join(tmpdir(), "warplyn-model-consent-"));
        const events: unknown[] = [];
        let accepting = true;
        const owner = createTelemetryOwner(
            {
                runtimePath: join(root, "runtime-settings.json"),
                delivery: {
                    supported: true,
                    capture: (event) => {
                        if (!accepting)
                            return false;

                        events.push(event);
                        return true;
                    },
                    start: () => undefined,
                    stop: () => undefined,
                    suspend: () => undefined,
                }
            }
        );
        const captureModel = (model: string) => owner.beginCapture()(
            {
                kind: "model_used",
                operation: "assistant",
                provider: "openai",
                model,
            }
        );
        try {
            for (let index = 0; index < 32; index++)
                captureModel(`disabled-${index}`);

            owner.setConsent(true);
            events.length = 0;
            accepting = false;
            for (let index = 0; index < 32; index++)
                captureModel(`rejected-${index}`);

            accepting = true;
            for (let index = 0; index < 32; index++)
                captureModel(`accepted-${index}`);

            captureModel("over-limit");
            assert.equal(events.length, 32);
            captureModel("accepted-0");
            assert.equal(events.length, 33);
            const staleCapture = owner.beginCapture();
            owner.setConsent(false);
            owner.setConsent(true);
            events.length = 0;
            staleCapture({ kind: "model_used", operation: "assistant", provider: "openai", model: "stale" });
            captureModel("fresh");
            assert.deepEqual(events, [{ kind: "model_used", operation: "assistant", provider: "openai", model: "fresh" }]);
        } finally {
            owner.dispose();
            rmSync(root, { recursive: true, force: true });
        }
    }
);


function createTelemetryEvent() {
    return { kind: "app_failure", source: "startup", failure: "unknown" } as const;
}


function createOwner(runtimePath: string, { osVersion, environment = {} }: { osVersion?: string; environment?: DeliveryEnvironment } = {}) {
    const delivery = createTelemetryDelivery(
        {
            packaged: true,
            appVersion: "0.1.0",
            delivery: { endpoint: "https://us.i.posthog.com/batch", projectKey: "test" },
            osVersion,
            environment,
        }
    );
    return createTelemetryOwner({ runtimePath, delivery });
}


// Product scenarios: settings.telemetry-consent
test(
    "AI stage timings reach PostHog only while their captured consent remains valid",
    async () => {
        const root = mkdtempSync(join(tmpdir(), "warplyn-stage-telemetry-"));
        const tasks = scheduler();
        const bodies: string[] = [];
        const owner = createOwner(
            join(root, "runtime-settings.json"),
            {
                environment: {
                    fetch: async (_input, init) => {
                        bodies.push(String(init?.body));
                        return new Response(null, { status: 200 });
                    },
                    scheduleTimeout: tasks.schedule,
                    clearScheduledTimeout: tasks.clear,
                }
            }
        );
        const event = {
            kind: "ai_stage_finished",
            stage: "editorial_generation",
            outcome: "failed",
            elapsedMs: 1500,
            failure: "provider",
            httpStatus: 503
        } as const;
        try {
            owner.setConsent(true);
            await tasks.run();
            bodies.length = 0;
            const capture = owner.beginCapture();
            capture(event);
            const modelEvent = { kind: "model_used", operation: "assistant", provider: "openai", model: "gpt-5.6" } as const;
            capture(modelEvent);
            const assistant = { outcome: "step_exhaustion", artifact: "none", durationMs: 300, stepCount: 6, stepDurationMs: 250, discoveryMisses: 6 } as const;
            const operation = { kind: "ai_operation_finished", operation: "assistant", outcome: "failed", elapsedMs: 310, assistant } as const;
            capture(operation);
            await tasks.run();
            const payload = JSON.parse(bodies[0]!);
            assert.deepEqual(payload.batch[2].properties.assistant, assistant);
            assert.equal(payload.batch[1].event, "model_used");
            assert.equal(payload.batch[1].properties.model, "gpt-5.6");
            assert.equal(payload.batch[1].properties.operation, "assistant");
            assert.equal(payload.batch[0].event, "ai_stage_finished");
            assert.equal(payload.batch[0].properties.elapsedMs, 1500);
            assert.equal(payload.batch[0].properties.stage, "editorial_generation");
            assert.equal(payload.batch[0].properties.failure, "provider");
            assert.equal(payload.batch[0].properties.httpStatus, 503);
            assert.equal(payload.batch[0].properties.appVersion, "0.1.0");
            assert.equal(payload.batch[0].properties.schemaVersion, 6);
            owner.setConsent(false);
            const disabledCapture = owner.beginCapture();
            owner.setConsent(true);
            capture(event);
            disabledCapture(event);
            capture(modelEvent);
            disabledCapture(modelEvent);
            capture(operation);
            disabledCapture(operation);
            await tasks.run();
            assert.equal(bodies.length, 2);
            assert.ok(!bodies[1]!.includes("ai_operation_finished"));
            assert.ok(JSON.parse(bodies[1]!).batch.every((item: { event: string }) => item.event !== "model_used"));
            assert.ok(JSON.parse(bodies[1]!).batch.every((item: { event: string }) => item.event !== "ai_stage_finished"));
        } finally {
            owner.dispose();
            rmSync(root, { recursive: true, force: true });
        }
    }
);


// Product scenarios: settings.telemetry-consent
test(
    "telemetry starts disabled, reports trusted OS version after opt-in, and clears identity on opt-out",
    async () => {
        const root = mkdtempSync(join(tmpdir(), "skladno-telemetry-test-"));
        const runtimePath = join(root, "runtime-settings.json");
        const tasks = scheduler();
        const bodies: string[] = [];
        const owner = createOwner(
            runtimePath,
            {
                osVersion: "trusted-os-version",
                environment: {
                    fetch: async (_input, init) => {
                        bodies.push(String(init?.body));
                        return new Response(null, { status: 200 });
                    },
                    scheduleTimeout: tasks.schedule,
                    clearScheduledTimeout: tasks.clear,
                },
            }
        );
        try {
            assert.deepEqual(owner.getConsent(), { enabled: false, supported: true });
            owner.capture(createTelemetryEvent());
            assert.equal(tasks.size, 0);
            assert.equal(bodies.length, 0);
            const firstIdentity = owner.setConsent(true).installationId;
            await tasks.run();
            bodies.length = 0;
            assert.deepEqual(owner.getConsent(), { enabled: true, supported: true, installationId: firstIdentity });
            owner.capture(createTelemetryEvent());
            await tasks.run();
            const payload = JSON.parse(bodies[0]!) as { batch: { properties: Record<string, unknown> }[] };
            assert.equal(payload.batch[0]?.properties.osVersion, "trusted-os-version");
            assert.equal(payload.batch[0]?.properties.analyticsSource, "desktop");
            assert.equal(payload.batch[0]?.properties.source, "startup");
            assert.equal("title" in payload.batch[0]!.properties, false);
            assert.deepEqual(owner.setConsent(false), { enabled: false, supported: true });
            assert.deepEqual(JSON.parse(readFileSync(runtimePath, "utf8")).telemetry, { consent: "denied" });
            const restarted = createOwner(runtimePath);
            assert.deepEqual(restarted.getConsent(), { enabled: false, supported: true });
            restarted.dispose();
            const enabled = owner.setConsent(true);
            assert.equal(enabled.enabled, true);
            assert.notEqual(enabled.installationId, firstIdentity);
            const optedInRestart = createOwner(runtimePath);
            assert.deepEqual(optedInRestart.getConsent(), enabled);
            optedInRestart.dispose();
        } finally {
            owner.dispose();
            rmSync(root, { recursive: true, force: true });
        }
    }
);

test(
    "operations begun without consent and stale generations are not delivered",
    async () => {
        const root = mkdtempSync(join(tmpdir(), "skladno-telemetry-test-"));
        const runtimePath = join(root, "runtime-settings.json");
        const tasks = scheduler();
        const bodies: string[] = [];
        writeFileSync(runtimePath, JSON.stringify({ telemetry: { consent: "denied" } }));
        const owner = createOwner(
            runtimePath,
            {
                environment: {
                    fetch: async (_input, init) => {
                        bodies.push(String(init?.body));
                        return new Response(null, { status: 200 });
                    },
                    scheduleTimeout: tasks.schedule,
                    clearScheduledTimeout: tasks.clear,
                },
            }
        );
        try {
            const disabled = owner.beginCaptureGeneration();
            owner.setConsent(true);
            owner.captureAtGeneration(createTelemetryEvent(), disabled);
            const enabled = owner.beginCaptureGeneration();
            owner.setConsent(false);
            owner.setConsent(true);
            owner.captureAtGeneration(createTelemetryEvent(), enabled);
            await tasks.run();
            assert.equal(bodies.length, 1);
            const appFailurePattern = /app_failure/;
            assert.doesNotMatch(bodies[0]!, appFailurePattern);
        } finally {
            owner.dispose();
            rmSync(root, { recursive: true, force: true });
        }
    }
);

test(
    "delivery retries network failures and rate limits once, then drops permanent failures and redirects",
    async () => {
        const root = mkdtempSync(join(tmpdir(), "skladno-telemetry-test-"));
        const runtimePath = join(root, "runtime-settings.json");
        const tasks = scheduler();
        let attempts = 0;
        const owner = createOwner(
            runtimePath,
            {
                environment: {
                    fetch: async () => {
                        attempts += 1;
                        if (attempts === 1)
                            throw new Error("offline");

                        if (attempts === 3)
                            return new Response(null, { status: 429, headers: { "retry-after": "0" } });

                        if (attempts === 5)
                            return new Response(null, { status: 400 });

                        return new Response(null, { status: 302, headers: { location: "https://outside.example/batch" } });
                    },
                    scheduleTimeout: tasks.schedule,
                    clearScheduledTimeout: tasks.clear,
                },
            }
        );
        try {
            owner.setConsent(true);
            owner.capture(createTelemetryEvent());
            await tasks.run();
            await tasks.run();
            owner.capture(createTelemetryEvent());
            await tasks.run();
            await tasks.run();
            owner.capture(createTelemetryEvent());
            await tasks.run();
            owner.capture(createTelemetryEvent());
            await tasks.run();
            assert.equal(attempts, 6);
            assert.equal(tasks.size, 0);
        } finally {
            owner.dispose();
            rmSync(root, { recursive: true, force: true });
        }
    }
);

test(
    "delivery expires old events, caps retained event rate, and stops an active request on opt-out",
    async () => {
        const root = mkdtempSync(join(tmpdir(), "skladno-telemetry-test-"));
        const runtimePath = join(root, "runtime-settings.json");
        const tasks = scheduler();
        let currentTime = 0;
        let attempts = 0;
        let batchSize = 0;
        let resolveRequest: (() => void) | undefined;
        const owner = createOwner(
            runtimePath,
            {
                environment: {
                    now: () => currentTime,
                    fetch: async (_input, init) => {
                        attempts += 1;
                        const eventAppFailurePattern = /"event":"app_failure"/g;
                        batchSize = String(init?.body).match(eventAppFailurePattern)?.length ?? 0;
                        if (attempts === 1)
                            return new Promise<Response>(
                                (resolve) => {
                                    resolveRequest = () => resolve(new Response(null, { status: 200 }));
                                    const signal = init?.signal;
                                    if (!signal)
                                        throw new Error("Expected an abort signal.");

                                    signal.addEventListener("abort", () => resolve(new Response(null, { status: 499 })), { once: true });
                                }
                            );

                        return new Response(null, { status: 200 });
                    },
                    scheduleTimeout: tasks.schedule,
                    clearScheduledTimeout: tasks.clear,
                },
            }
        );
        try {
            owner.setConsent(true);
            owner.capture(createTelemetryEvent());
            currentTime = 5 * 60_000 + 1;
            await tasks.run();
            assert.equal(attempts, 0);
            for (let index = 0; index < 101; index += 1)
                owner.capture(createTelemetryEvent());

            await tasks.run();
            assert.equal(attempts, 1);
            assert.equal(batchSize, 100);
            owner.setConsent(false);
            resolveRequest?.();
            await new Promise((resolve) => setImmediate(resolve));
            assert.equal(tasks.size, 0);
        } finally {
            owner.dispose();
            rmSync(root, { recursive: true, force: true });
        }
    }
);

test(
    "delivery retries a timed-out request once",
    async () => {
        const root = mkdtempSync(join(tmpdir(), "skladno-telemetry-test-"));
        const runtimePath = join(root, "runtime-settings.json");
        const tasks = scheduler();
        let attempts = 0;
        const owner = createOwner(
            runtimePath,
            {
                environment: {
                    requestTimeout: 1,
                    fetch: async (_input, init) => new Promise<Response>(
                        (_resolve, reject) => {
                            attempts += 1;
                            const signal = init?.signal;
                            if (!signal)
                                throw new Error("Expected an abort signal.");

                            signal.addEventListener("abort", () => reject(new DOMException("Timed out", "AbortError")), { once: true });
                        }
                    ),
                    scheduleTimeout: tasks.schedule,
                    clearScheduledTimeout: tasks.clear,
                },
            }
        );
        try {
            owner.setConsent(true);
            owner.capture(createTelemetryEvent());
            await tasks.run();
            await new Promise((resolve) => setTimeout(resolve, 5));
            await tasks.run();
            await new Promise((resolve) => setTimeout(resolve, 5));
            assert.equal(attempts, 2);
            assert.equal(tasks.size, 0);
        } finally {
            owner.dispose();
            rmSync(root, { recursive: true, force: true });
        }
    }
);

test(
    "telemetry delivery configuration accepts only the packaged finite shape",
    () => {
        const root = mkdtempSync(join(tmpdir(), "skladno-telemetry-config-test-"));
        const path = join(root, "telemetry.json");
        try {
            writeFileSync(path, JSON.stringify({ endpoint: "https://us.i.posthog.com/batch", projectKey: "public" }));
            assert.deepEqual(readTelemetryDelivery(path), { endpoint: "https://us.i.posthog.com/batch", projectKey: "public" });
            writeFileSync(path, JSON.stringify({ endpoint: "https://us.i.posthog.com/batch", projectKey: "public", secret: "no" }));
            assert.equal(readTelemetryDelivery(path), undefined);
        } finally {
            rmSync(root, { recursive: true, force: true });
        }
    }
);
