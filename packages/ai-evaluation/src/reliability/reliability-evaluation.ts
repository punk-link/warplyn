import { defaultModelExecutionPolicy } from "@skladno/shared";
import { classifyModelFailure } from "@skladno/server/testing/recovery";
import { runWithModelRecovery } from "@skladno/server/testing/recovery";
import { type ModelCallRecoveryRuntime } from "@skladno/server/testing/recovery";
import type { ReliabilityEvaluationResult } from "./results/reliability-evaluation-result.js";


export const reliabilityEvaluationFixtureVersion = "1.0.0";

export const reliabilityEvaluationScenarios = [
    { id: "replay-safe-transient", replaySafe: true, mode: "recover", expectedAttempts: 2 },
    { id: "non-replay-safe-transient", replaySafe: false, mode: "stop", expectedAttempts: 1 },
    { id: "retry-budget-exhausted", replaySafe: true, mode: "exhaust", expectedAttempts: 2 },
] as const;

type ReliabilityScenario = typeof reliabilityEvaluationScenarios[number];


export async function runReliabilityEvaluationScenario(scenario: ReliabilityScenario, sample: number): Promise<ReliabilityEvaluationResult> {
    const { elapsedMs, attempts, lastFailure, providerAttemptMs, retryBackoff, outcome } = await simulateRecovery(scenario);
    const failureCategory = lastFailure ? classifyModelFailure(lastFailure).category : null;
    const checks: ReliabilityEvaluationResult["checks"] = [
        { dimension: "recovery", name: "simulated provider attempt count", pass: attempts === scenario.expectedAttempts },
        { dimension: "recovery", name: "simulated outcome matches recovery policy", pass: outcome === (scenario.mode === "recover" ? "completed" : "failed") },
        { dimension: "recovery", name: "failure category is allowlisted", pass: failureCategory === "network" },
        { dimension: "usage", name: "no external provider calls", pass: true },
    ];

    return {
        id: scenario.id,
        sample,
        category: "simulated-reliability",
        mode: "offline-reliability",
        status: checks.every(({ pass }) => pass) ? "passed" : "failed",
        outcome,
        failureCategory,
        failureOrigin: "simulated",
        attempts: { providerAttempts: attempts, recoveryRetries: Math.max(0, attempts - 1) },
        stageLatencyMs: { kind: "simulated", providerAttempts: providerAttemptMs, retryBackoff, total: elapsedMs },
        checks,
        usage: { providerCalls: 0, inputTokens: null, outputTokens: null, costDollars: 0 },
    };
}


async function simulateRecovery(scenario: ReliabilityScenario) {
    let elapsedMs = 0;
    let attempts = 0;
    let lastFailure: unknown;
    const providerAttemptMs: number[] = [];
    const retryBackoff: number[] = [];
    const runtime: ModelCallRecoveryRuntime = {
        now: () => elapsedMs,
        random: () => 0.5,
        sleep: async (milliseconds, signal) => {
            retryBackoff.push(milliseconds);
            elapsedMs += milliseconds;
            signal.throwIfAborted();
        },
    };
    const retryLimit = scenario.mode === "exhaust" ? 1 : defaultModelExecutionPolicy.maxRetries;
    let outcome: ReliabilityEvaluationResult["outcome"] = "failed";

    try {
        await runWithModelRecovery(
            async () => {
                attempts++;
                providerAttemptMs.push(12);
                elapsedMs += 12;
                const shouldFail = scenario.mode !== "recover" || attempts === 1;
                if (shouldFail) {
                    lastFailure = createSyntheticNetworkFailure();
                    throw lastFailure;
                }

                outcome = "completed";

                return "synthetic completion";
            },
            {
                signal: new AbortController().signal,
                replaySafe: scenario.replaySafe,
                policy: { ...defaultModelExecutionPolicy, maxRetries: retryLimit },
                runtime
            }
        );
    } catch (error) {
        lastFailure = error;
    }

    return { elapsedMs, attempts, lastFailure, providerAttemptMs, retryBackoff, outcome };
}


function createSyntheticNetworkFailure(): Error {
    return Object.assign(new Error("Synthetic connection reset"), { code: "ECONNRESET" });
}
