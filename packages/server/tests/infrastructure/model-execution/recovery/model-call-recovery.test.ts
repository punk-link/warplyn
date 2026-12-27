import assert from "node:assert/strict";
import test from "node:test";
import type { APICallError } from "ai";
import { createApiFailure } from "../../../../test-support/model-api-error.test-fixture.js";
import { defaultModelExecutionPolicy } from "@skladno/shared";

import { MODEL_EXECUTION_ERROR } from "../../../../src/application/model-execution/errors/model-execution-errors.js";
import { ModelExecutionError } from "../../../../src/application/model-execution/errors/model-execution-error.js";
import { classifyModelFailure } from "../../../../src/infrastructure/model-execution/recovery/model-failure-classifier.js";
import { runWithModelRecovery } from "../../../../src/infrastructure/model-execution/recovery/model-call-recovery.js";
import type { ModelCallRecoveryRuntime } from "../../../../src/infrastructure/model-execution/recovery/model-call-recovery-runtime.js";


// Product scenarios: editorial-workflows.assistant-request-recovery
const syntheticDeadlineElapsedPattern = /Synthetic deadline elapsed/;


function apiFailure(statusCode: number, retryAfter?: string, message = "Synthetic provider failure"): APICallError {
    return createApiFailure(
        {
            message,
            statusCode,
            responseHeaders: retryAfter ? { "Retry-After": retryAfter } : undefined,
        }
    );
}


function createFakeRuntime(random = 0.5) {
    let now = 0;
    const sleeps: number[] = [];
    const runtime: ModelCallRecoveryRuntime = {
        now: () => now,
        random: () => random,
        sleep: async (milliseconds, signal) => {
            sleeps.push(milliseconds);
            now += milliseconds;
            signal.throwIfAborted();
        },
    };

    return { runtime, sleeps };
}


function createFailingCall(error: unknown) {
    let attempts = 0;
    return {
        execute: async () => {
            attempts += 1;
            throw error;
        },
        attempts: () => attempts,
    };
}


test(
    "a replay-safe throttled call honors Retry-After and makes exactly one retry",
    async () => {
        const { runtime, sleeps } = createFakeRuntime();
        let attempts = 0;
        const result = await runWithModelRecovery(
            async () => {
                attempts += 1;
                if (attempts === 1)
                    throw apiFailure(429, "2");

                return "completed";
            },
            { signal: new AbortController().signal, replaySafe: true, runtime }
        );

        assert.equal(result, "completed");
        assert.equal(attempts, 2);
        assert.deepEqual(sleeps, [2000]);
    }
);


test(
    "an excessive Retry-After stops without another provider attempt",
    async () => {
        const { runtime, sleeps } = createFakeRuntime();
        const failure = apiFailure(429, "6");

        const call = createFailingCall(failure);
        await assert.rejects(
            runWithModelRecovery(
                call.execute,
                { signal: new AbortController().signal, replaySafe: true, runtime }
            ),
            (error) => error === failure
        );

        assert.equal(call.attempts(), 1);
        assert.deepEqual(sleeps, []);
    }
);


test(
    "a connection failure uses bounded jitter and the explicit two-attempt limit",
    async () => {
        const { runtime, sleeps } = createFakeRuntime(0.5);
        let attempts = 0;
        const result = await runWithModelRecovery(
            async () => {
                attempts += 1;
                if (attempts === 1)
                    throw Object.assign(new Error("Synthetic connection failure"), { code: "ECONNRESET" });

                return "completed";
            },
            { signal: new AbortController().signal, replaySafe: true, runtime }
        );

        assert.equal(result, "completed");
        assert.equal(attempts, 2);
        assert.deepEqual(sleeps, [125]);
    }
);


test(
    "zero retries makes exactly one provider attempt",
    async () => {
        const { runtime, sleeps } = createFakeRuntime();
        const failure = apiFailure(503);

        const call = createFailingCall(failure);
        await assert.rejects(
            runWithModelRecovery(
                call.execute,
                {
                    signal: new AbortController().signal,
                    replaySafe: true,
                    policy: { ...defaultModelExecutionPolicy, maxRetries: 0 },
                    runtime
                }
            ),
            (error) => error === failure
        );

        assert.equal(call.attempts(), 1);
        assert.deepEqual(sleeps, []);
    }
);


test(
    "the configured retry count means extra attempts after the original",
    async () => {
        const { runtime, sleeps } = createFakeRuntime();
        let attempts = 0;
        const result = await runWithModelRecovery(
            async () => {
                attempts += 1;
                if (attempts <= 2)
                    throw apiFailure(503);

                return "completed";
            },
            {
                signal: new AbortController().signal,
                replaySafe: true,
                policy: { ...defaultModelExecutionPolicy, maxRetries: 2 },
                runtime
            }
        );

        assert.equal(result, "completed");
        assert.equal(attempts, 3);
        assert.deepEqual(sleeps, [125, 250]);
    }
);


test(
    "a connection retry-after cap prevents a delay that exceeds the selected policy",
    async () => {
        const { runtime, sleeps } = createFakeRuntime();
        const failure = apiFailure(429, "2");

        const call = createFailingCall(failure);
        await assert.rejects(
            runWithModelRecovery(
                call.execute,
                {
                    signal: new AbortController().signal,
                    replaySafe: true,
                    policy: { ...defaultModelExecutionPolicy, maxRetryAfterMs: 1000 },
                    runtime
                }
            ),
            (error) => error === failure
        );

        assert.equal(call.attempts(), 1);
        assert.deepEqual(sleeps, []);
    }
);


test(
    "only known temporary HTTP statuses make exactly one retry",
    async () => {
        for (const statusCode of [408, 425, 429, 500, 502, 503, 504]) {
            const { runtime, sleeps } = createFakeRuntime();
            let attempts = 0;
            const result = await runWithModelRecovery(
                async () => {
                    attempts += 1;
                    if (attempts === 1)
                        throw apiFailure(statusCode);

                    return "completed";
                },
                { signal: new AbortController().signal, replaySafe: true, runtime }
            );

            assert.equal(result, "completed", `status ${statusCode}`);
            assert.equal(attempts, 2, `status ${statusCode}`);
            assert.deepEqual(sleeps, [125], `status ${statusCode}`);
        }
    }
);


test(
    "permanent and unknown HTTP statuses veto retry despite broad network diagnostics",
    async () => {
        for (const statusCode of [501, 505, 599, 400, 401]) {
            const { runtime, sleeps } = createFakeRuntime();
            const message = statusCode === 400 || statusCode === 401
                ? "Synthetic network error while contacting provider"
                : "Synthetic provider failure";
            const failure = apiFailure(statusCode, undefined, message);

            const call = createFailingCall(failure);
            await assert.rejects(
                runWithModelRecovery(
                    call.execute,
                    { signal: new AbortController().signal, replaySafe: true, runtime }
                ),
                (error) => error === failure
            );

            assert.equal(call.attempts(), 1, `status ${statusCode}`);
            assert.deepEqual(sleeps, [], `status ${statusCode}`);
            assert.deepEqual(
                classifyModelFailure(failure),
                statusCode >= 500
                    ? { category: "network", status: statusCode }
                    : { category: "provider", status: statusCode }
            );
        }
    }
);


test(
    "non-replay-safe calls stop after one failed attempt",
    async () => {
        const { runtime, sleeps } = createFakeRuntime();
        const failure = apiFailure(503);

        const call = createFailingCall(failure);
        await assert.rejects(
            runWithModelRecovery(
                call.execute,
                { signal: new AbortController().signal, replaySafe: false, runtime }
            ),
            (error) => error === failure
        );

        assert.equal(call.attempts(), 1);
        assert.deepEqual(sleeps, []);
    }
);


test(
    "unknown and incomplete outcomes stop without replay",
    async () => {
        const { runtime, sleeps } = createFakeRuntime();
        const failures = [
            new Error("Synthetic ambiguous outcome"),
            new ModelExecutionError(MODEL_EXECUTION_ERROR.INCOMPLETE_STREAM, MODEL_EXECUTION_ERROR.INCOMPLETE_STREAM)
        ];

        for (const failure of failures) {
            const call = createFailingCall(failure);
            await assert.rejects(
                runWithModelRecovery(
                    call.execute,
                    { signal: new AbortController().signal, replaySafe: true, runtime }
                ),
                (error) => error === failure
            );
            assert.equal(call.attempts(), 1);
        }

        assert.deepEqual(sleeps, []);
    }
);


test(
    "cancellation during backoff prevents the next attempt",
    async () => {
        const controller = new AbortController();
        const sleeps: number[] = [];
        let attempts = 0;
        const runtime: ModelCallRecoveryRuntime = {
            now: () => 0,
            random: () => 0.5,
            sleep: async (milliseconds, signal) => {
                sleeps.push(milliseconds);
                controller.abort(new Error("Synthetic deadline elapsed"));
                signal.throwIfAborted();
            },
        };

        await assert.rejects(
            runWithModelRecovery(
                async () => {
                    attempts += 1;
                    throw apiFailure(503);
                },
                { signal: controller.signal, replaySafe: true, runtime }
            ),
            syntheticDeadlineElapsedPattern
        );

        assert.equal(attempts, 1);
        assert.deepEqual(sleeps, [125]);
    }
);


test(
    "a deadline aborts an in-flight model call and rejects a late result",
    async () => {
        const controller = new AbortController();
        let finish: ((value: string) => void) | undefined;
        let attempts = 0;
        const pending = runWithModelRecovery(
            () => {
                attempts += 1;
                return new Promise<string>(
                    (resolve) => {
                        finish = resolve;
                    }
                );
            },
            { signal: controller.signal, replaySafe: true }
        );

        controller.abort(new Error("Synthetic deadline elapsed"));
        await assert.rejects(pending, syntheticDeadlineElapsedPattern);
        finish?.("late output");

        assert.equal(attempts, 1);
    }
);
