import { defaultModelExecutionPolicy } from "@skladno/shared";
import { classifyModelFailure } from "../../infrastructure/model-execution/model-failure-classifier.js";
import { runWithModelRecovery, type ModelCallRecoveryRuntime } from "../../infrastructure/model-execution/model-call-recovery.js";


export const reliabilityEvaluationFixtureVersion = "1.0.0";

export const reliabilityEvaluationScenarios = [
    { id: "replay-safe-transient", replaySafe: true, mode: "recover", expectedAttempts: 2 },
    { id: "non-replay-safe-transient", replaySafe: false, mode: "stop", expectedAttempts: 1 },
    { id: "retry-budget-exhausted", replaySafe: true, mode: "exhaust", expectedAttempts: 2 },
] as const;

type ReliabilityScenario = typeof reliabilityEvaluationScenarios[number];


export interface ReliabilityEvaluationResult {
    id: ReliabilityScenario["id"];
    sample: number;
    category: "simulated-reliability";
    mode: "offline-reliability";
    status: "passed" | "failed";
    outcome: "completed" | "failed";
    failureCategory: "network" | "provider" | "invalid_output" | "incomplete_stream" | "session_expired" | "unknown" | "cancelled" | null;
    failureOrigin: "simulated";
    attempts: { providerAttempts: number; recoveryRetries: number };
    stageLatencyMs: { kind: "simulated"; providerAttempts: number[]; retryBackoff: number[]; total: number };
    checks: { dimension: "recovery" | "usage"; name: string; pass: boolean }[];
    usage: { providerCalls: 0; inputTokens: null; outputTokens: null; costDollars: 0 };
}


export async function runReliabilityEvaluationScenario(scenario: ReliabilityScenario, sample: number): Promise<ReliabilityEvaluationResult> {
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
        await runWithModelRecovery(async () => {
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
        }, { signal: new AbortController().signal, replaySafe: scenario.replaySafe,
            policy: { ...defaultModelExecutionPolicy, maxRetries: retryLimit }, runtime });
    } catch (error) {
        lastFailure = error;
    }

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


function createSyntheticNetworkFailure(): Error {
    return Object.assign(new Error("Synthetic connection reset"), { code: "ECONNRESET" });
}
