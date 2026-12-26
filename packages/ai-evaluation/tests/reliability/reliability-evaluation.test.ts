import assert from "node:assert/strict";
import test from "node:test";
import { reliabilityEvaluationScenarios, runReliabilityEvaluationScenario } from "../../src/reliability/reliability-evaluation.js";


test(
    "simulated recovery repeats use the production retry owner and retain bounded attempts",
    async () => {
        const results = [];
        for (const scenario of reliabilityEvaluationScenarios) {
            for (let sample = 1; sample <= 2; sample++)
                results.push(await runReliabilityEvaluationScenario(scenario, sample));
        }

        assert.equal(results.length, reliabilityEvaluationScenarios.length * 2);
        assert.ok(results.every((result) => result.status === "passed"));
        assert.ok(results.every((result) => result.usage.providerCalls === 0));
        assert.deepEqual(
            results.filter(({ id }) => id === "replay-safe-transient").map(({ attempts }) => attempts),
            [{ providerAttempts: 2, recoveryRetries: 1 }, { providerAttempts: 2, recoveryRetries: 1 }]
        );
        assert.deepEqual(
            results.filter(({ id }) => id === "non-replay-safe-transient").map(({ attempts }) => attempts),
            [{ providerAttempts: 1, recoveryRetries: 0 }, { providerAttempts: 1, recoveryRetries: 0 }]
        );
        assert.deepEqual(
            results.filter(({ id }) => id === "retry-budget-exhausted").map(({ attempts }) => attempts),
            [{ providerAttempts: 2, recoveryRetries: 1 }, { providerAttempts: 2, recoveryRetries: 1 }]
        );
        assert.deepEqual(
            results.find(({ id }) => id === "replay-safe-transient")?.stageLatencyMs,
            { kind: "simulated", providerAttempts: [12, 12], retryBackoff: [125], total: 149 }
        );
        assert.ok(results.every((result) => result.failureOrigin === "simulated" && result.failureCategory === "network"));
        assert.ok(results.every((result) => result.stageLatencyMs.kind === "simulated"));
    }
);
