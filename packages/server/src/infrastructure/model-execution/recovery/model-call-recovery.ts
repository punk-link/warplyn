import { classifyModelFailure } from "./model-failure-classifier.js";
import { defaultModelExecutionPolicy, type ModelExecutionPolicy } from "@skladno/shared";
import type { ModelCallRecoveryRuntime } from "./model-call-recovery-runtime.js";


const baseRetryDelayMs = 250;
const maxJitterDelayMs = 1000;
const retryableNetworkStatuses = new Set([408, 425, 429, 500, 502, 503, 504]);


interface ModelCallRecoveryOptions {
    signal: AbortSignal;
    replaySafe: boolean;
    policy?: ModelExecutionPolicy;
    runtime?: ModelCallRecoveryRuntime;
}


const systemRuntime: ModelCallRecoveryRuntime = {
    now: () => Date.now(),
    random: () => Math.random(),
    sleep: sleepWithSignal,
};


export async function runWithModelRecovery<T>(
    execute: (attempt: number) => Promise<T>,
    options: ModelCallRecoveryOptions,
): Promise<T> {
    let attempt = 0;

    while (attempt <= (options.policy ?? defaultModelExecutionPolicy).maxRetries) {
        options.signal.throwIfAborted();
        attempt += 1;
        try {
            return await awaitWithAbort(execute(attempt), options.signal);
        } catch (error) {
            if (!await waitForModelRetry(error, attempt, options))
                throw error;
        }
    }

    throw new Error("Model call ended without an attempt result.");
}


export async function waitForModelRetry(
    error: unknown,
    attempt: number,
    options: ModelCallRecoveryOptions,
): Promise<boolean> {
    options.signal.throwIfAborted();
    const runtime = options.runtime ?? systemRuntime;
    const policy = options.policy ?? defaultModelExecutionPolicy;
    const classification = classifyModelFailure(error, { now: runtime.now() });
    if (!options.replaySafe || attempt > policy.maxRetries || !isTemporaryNetworkFailure(classification))
        return false;

    const delay = getRetryDelay(classification.retryAfterMs, policy.maxRetryAfterMs, attempt, runtime.random());
    if (delay === undefined)
        return false;

    await runtime.sleep(delay, options.signal);
    options.signal.throwIfAborted();

    return true;
}


function isTemporaryNetworkFailure(classification: ReturnType<typeof classifyModelFailure>): boolean {
    if (classification.category !== "network")
        return false;

    if (classification.status === undefined)
        return true;

    return retryableNetworkStatuses.has(classification.status);
}


function getRetryDelay(retryAfterMs: number | undefined, maxRetryAfterMs: number, attempt: number, random: number): number | undefined {
    if (retryAfterMs !== undefined && retryAfterMs > maxRetryAfterMs)
        return undefined;

    const jitterLimit = Math.min(maxJitterDelayMs, baseRetryDelayMs * 2 ** (attempt - 1));
    const safeRandom = Number.isFinite(random) ? Math.max(0, Math.min(random, 0.999999)) : 0;
    const jitter = Math.floor(jitterLimit * safeRandom);

    return Math.max(retryAfterMs ?? 0, jitter);
}


function awaitWithAbort<T>(operation: Promise<T>, signal: AbortSignal): Promise<T> {
    signal.throwIfAborted();
    let onAbort: () => void = () => undefined;
    const aborted = new Promise<never>(
        (_resolve, reject) => {
            onAbort = () => reject(signal.reason);
            signal.addEventListener("abort", onAbort, { once: true });
            if (signal.aborted)
                onAbort();
        }
    );

    return Promise.race([operation, aborted]).finally(() => signal.removeEventListener("abort", onAbort));
}


function sleepWithSignal(milliseconds: number, signal: AbortSignal): Promise<void> {
    signal.throwIfAborted();
    if (milliseconds <= 0)
        return Promise.resolve();

    return new Promise(
        (resolve, reject) => {
            const timer = setTimeout(finish, milliseconds);
            const onAbort = () => {
                clearTimeout(timer);
                signal.removeEventListener("abort", onAbort);
                reject(signal.reason);
            };


            function finish() {
                signal.removeEventListener("abort", onAbort);
                resolve();
            }


            signal.addEventListener("abort", onAbort, { once: true });
            if (signal.aborted)
                onAbort();
        }
    );
}
