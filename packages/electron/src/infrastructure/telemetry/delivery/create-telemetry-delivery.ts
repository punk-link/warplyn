import { type TelemetryEvent } from "@skladno/shared";
import { createOutboundTelemetryEvent } from "../events/create-outbound-telemetry-event.js";
import { release } from "node:os";
import { parseTelemetryDeliveryConfiguration } from "../configuration/telemetry-delivery-configuration.js";
import type { TelemetryDelivery } from "./telemetry-delivery.js";
import { createTelemetryQueueStore } from "../storage/telemetry-queue-store.js";
export { readTelemetryDelivery } from "../configuration/telemetry-delivery-configuration.js";

const queueLimit = 100;

const eventRateLimit = 100;

const eventRateWindowMs = 60_000;

const eventExpiryMs = 5 * 60_000;

const flushDelayMs = 5_000;

const retryDelayMs = 5_000;

const maxRetryDelayMs = 30_000;

const requestTimeoutMs = 3_000;

const maxRetries = 1;


interface QueuedEvent {
    readonly event: TelemetryEvent;
    readonly outbound: NonNullable<ReturnType<typeof createOutboundTelemetryEvent>>;
    readonly queuedAt: number;
    readonly retries: number;
}


interface ActiveRequest {
    readonly controller: AbortController;
    readonly generation: number;
    readonly batch: readonly QueuedEvent[];
}


interface DeliveryState {
    readonly generation: number;
    readonly queue: readonly QueuedEvent[];
    readonly timer: ReturnType<typeof setTimeout> | undefined;
    readonly activeRequest: ActiveRequest | undefined;
    readonly disposed: boolean;
    readonly rateWindowStartedAt: number;
    readonly acceptedInRateWindow: number;
}


interface TelemetryDeliveryEnvironment {
    readonly fetch?: typeof fetch;
    readonly scheduleTimeout?: (callback: () => void, delay: number) => ReturnType<typeof setTimeout>;
    readonly clearScheduledTimeout?: (timeout: ReturnType<typeof setTimeout>) => void;
    readonly now?: () => number;
    readonly requestTimeout?: number;
}


function retryAfter(response: Response): number {
    const seconds = Number(response.headers.get("retry-after"));
    if (!Number.isFinite(seconds) || seconds < 0)
        return retryDelayMs;

    return Math.min(maxRetryDelayMs, Math.round(seconds * 1_000));
}


export function createTelemetryDelivery(
    { packaged, appVersion, delivery, osVersion = release(), environment = {}, queuePath }: {
        packaged: boolean;
        appVersion: string;
        delivery?: { endpoint?: string; projectKey?: string };
        osVersion?: string;
        environment?: TelemetryDeliveryEnvironment;
        queuePath?: string;
    }
): TelemetryDelivery {
    const { fetch: fetchImplementation = fetch, scheduleTimeout = (callback, delay) => setTimeout(callback, delay),
        clearScheduledTimeout = clearTimeout, now = Date.now, requestTimeout = requestTimeoutMs } = environment;
    const deliveryConfiguration = packaged ? parseTelemetryDeliveryConfiguration(delivery ?? {}) : undefined;
    const supported = Boolean(deliveryConfiguration);
    const store = packaged && queuePath ? createTelemetryQueueStore(queuePath) : undefined;
    const expiryMs = store ? 24 * 60 * 60_000 : eventExpiryMs;
    let installationId: string | undefined;
    let loading = false;
    let state: DeliveryState = {
        generation: 0,
        queue: [],
        timer: undefined,
        activeRequest: undefined,
        disposed: false,
        rateWindowStartedAt: now(),
        acceptedInRateWindow: 0,
    };


    function suspend(): void {
        const { activeRequest, timer } = state;
        state = {
            ...state,
            generation: state.generation + 1,
            queue: [],
            timer: undefined,
            activeRequest: undefined,
        };
        activeRequest?.controller.abort();
        if (timer !== undefined)
            clearScheduledTimeout(timer);
    }


    function stop(): void {
        installationId = undefined;
        loading = false;
        suspend();
        store?.clear();
    }


    function persist(): void {
        if (!store || !installationId || loading)
            return;

        const entries = [...(state.activeRequest?.batch ?? []), ...state.queue]
            .map(({ event, queuedAt, outbound }) => ({ event, queuedAt, appVersion: outbound.properties.appVersion, uuid: outbound.uuid }));
        store.save(installationId, entries);
    }


    function start(id: string): void {
        installationId = id;
        if (!store)
            return;

        loading = true;
        const currentGeneration = state.generation;
        void store.load(id, now(), expiryMs).then(
            (entries) => {
                if (currentGeneration !== state.generation || installationId !== id)
                    return;

                const restored = entries.flatMap(
                    ({ event, queuedAt, appVersion: originalVersion, uuid }) => {
                        const outbound = createOutboundTelemetryEvent(event, id, originalVersion ?? appVersion, osVersion);
                        if (!outbound)
                            return [];

                        outbound.properties.timestamp = new Date(queuedAt).toISOString();
                        if (uuid)
                            outbound.uuid = uuid;

                        return [{ event, outbound, queuedAt, retries: 0 }];
                    }
                );

                state = { ...state, queue: [...restored.slice(0, queueLimit - state.queue.length), ...state.queue] };
                loading = false;
                persist();
                schedule(currentGeneration);
            }
        );
    }


    function schedule(currentGeneration: number, delay = flushDelayMs): void {
        if (state.disposed || currentGeneration !== state.generation || !state.queue.length || state.timer !== undefined)
            return;

        state = { ...state, timer: scheduleTimeout(() => void flush(currentGeneration), delay) };
    }


    function retainedCount(): number {
        return state.queue.length + (state.activeRequest?.generation === state.generation ? state.activeRequest.batch.length : 0);
    }


    function withinRateLimit(): boolean {
        const current = now();
        const windowExpired = current - state.rateWindowStartedAt >= eventRateWindowMs;
        const windowStartedAt = windowExpired ? current : state.rateWindowStartedAt;
        const acceptedInRateWindow = windowExpired ? 0 : state.acceptedInRateWindow;

        if (acceptedInRateWindow >= eventRateLimit)
            return false;

        state = { ...state, rateWindowStartedAt: windowStartedAt, acceptedInRateWindow: acceptedInRateWindow + 1 };

        return true;
    }


    async function flush(currentGeneration = state.generation): Promise<void> {
        state = { ...state, timer: undefined };
        if (state.disposed || currentGeneration !== state.generation || !deliveryConfiguration || !state.queue.length || state.activeRequest || loading)
            return;

        const startedAt = now();
        const batch = state.queue.filter((entry) => startedAt - entry.queuedAt <= expiryMs);
        state = { ...state, queue: [] };
        if (!batch.length) {
            persist();
            schedule(currentGeneration);

            return;
        }

        const controller = new AbortController();
        state = { ...state, activeRequest: { controller, generation: currentGeneration, batch } };
        persist();
        const timeout = setTimeout(() => controller.abort(), requestTimeout);
        const { retry, delay } = await (async () => {
            try {
                const response = await fetchImplementation(
                    deliveryConfiguration.endpoint,
                    {
                        method: "POST",
                        headers: { "content-type": "application/json" },
                        body: JSON.stringify({ api_key: deliveryConfiguration.projectKey, batch: batch.map((entry) => entry.outbound) }),
                        signal: controller.signal,
                        redirect: "manual",
                    }
                );
                return {
                    retry: response.status === 429 || response.status >= 500,
                    delay: response.status === 429 ? retryAfter(response) : retryDelayMs,
                };
            } catch {
                return { retry: true, delay: retryDelayMs };
            }
        })();

        clearTimeout(timeout);
        finishRequest(controller, batch, currentGeneration, retry, delay);
    }


    function finishRequest(controller: AbortController, batch: readonly QueuedEvent[], currentGeneration: number, retry: boolean, delay: number): void {
        if (currentGeneration !== state.generation)
            return;

        if (state.activeRequest?.controller === controller)
            state = { ...state, activeRequest: undefined };

        if (!state.disposed && currentGeneration === state.generation && retry) {
            const retried = batch
                .filter((entry) => (store || entry.retries < maxRetries) && now() - entry.queuedAt <= expiryMs)
                .map((entry) => ({ ...entry, retries: entry.retries + 1 }));
            state = { ...state, queue: [...retried, ...state.queue] };
        }

        persist();
        const retryInterval = store ? maxRetryDelayMs : delay;
        schedule(currentGeneration, retry ? retryInterval : flushDelayMs);
    }


    function capture(event: TelemetryEvent, installationId: string): boolean {
        if (state.disposed || !supported || retainedCount() >= queueLimit)
            return false;

        const outbound = createOutboundTelemetryEvent(event, installationId, appVersion, osVersion);
        if (!outbound || !withinRateLimit())
            return false;

        const queuedAt = now();
        outbound.properties.timestamp = new Date(queuedAt).toISOString();
        state = { ...state, queue: [...state.queue, { event: { ...event }, outbound, queuedAt, retries: 0 }] };
        persist();
        schedule(state.generation);

        return true;
    }


    return { supported, capture, start, suspend, stop };
}


export type { TelemetryDelivery } from "./telemetry-delivery.js";
