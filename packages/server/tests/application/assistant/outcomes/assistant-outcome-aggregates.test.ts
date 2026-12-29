import assert from "node:assert/strict";
import test from "node:test";
import { AssistantOutcomeAggregates } from "../../../../src/application/assistant/outcomes/assistant-outcome-aggregates.js";
import { AssistantOutcomeRun } from "../../../../src/application/assistant/outcomes/assistant-outcome-run.js";
import { observeAssistantOutcome } from "../../../../src/application/assistant/outcomes/assistant-outcome-observation.js";

// Product scenarios: cross-cutting.assistant-local-outcomes
test(
    "aggregate retention, copied snapshots, count and duration limits are bounded",
    () => {
        const aggregates = new AssistantOutcomeAggregates();
        for (let index = 0; index < 300; index += 1)
            aggregates.record(
                aggregates.epoch(),
                {
                    outcome: index < 44 ? "failed" : "completed",
                    artifact: index < 44 ? "none" : "proposal",
                    durationMs: 1e15,
                    steps: { count: 200, durationMs: 1e15 },
                    discoveryMisses: 200,
                }
            );

        const report = aggregates.snapshot();
        assert.equal(report.runs.count, 256);
        assert.equal(report.runs.durationMs, 256 * 600_000);
        assert.deepEqual(report.steps, { count: 256 * 6, durationMs: 256 * 600_000 });
        assert.equal(report.discoveryMisses, 256 * 6);
        assert.equal(report.artifacts.proposal, 256);
        report.runs.outcomes.completed = -1;
        assert.equal(aggregates.snapshot().runs.outcomes.completed, 256);
    }
);

test(
    "allowlists discard arbitrary dimensions, extra private fields and invalid numbers",
    () => {
        const aggregates = new AssistantOutcomeAggregates();
        const measurement = {
            outcome: "completed" as const,
            artifact: "none" as const,
            durationMs: NaN,
            steps: { count: Infinity, durationMs: -5, prompt: "PRIVATE" },
            discoveryMisses: -9,
            articleId: "PRIVATE",
            articleContent: "PRIVATE",
            prompt: "PRIVATE",
            output: "PRIVATE",
            credentials: "PRIVATE",
            providerData: "PRIVATE",
            capabilityId: "PRIVATE",
            modelId: "PRIVATE",
            toolArguments: { secret: "PRIVATE" },
            error: new Error("PRIVATE"),
        };
        aggregates.record(aggregates.epoch(), measurement);
        aggregates.record(aggregates.epoch(), { ...measurement, outcome: "PRIVATE" as "completed" });
        aggregates.record(aggregates.epoch(), { ...measurement, artifact: "__proto__" as "none" });
        const report = aggregates.snapshot();
        assert.equal(report.runs.count, 1);
        assert.deepEqual(report.steps, { count: 0, durationMs: 0 });
        assert.equal(report.runs.durationMs, 0);
        assert.equal(report.discoveryMisses, 0);
        assert.ok(!JSON.stringify(aggregates).includes("PRIVATE"));
        assert.ok(!JSON.stringify(report).includes("PRIVATE"));
    }
);

test(
    "clear drops retained data and excludes runs already in flight",
    () => {
        const aggregates = new AssistantOutcomeAggregates();
        const beforeClear = new AssistantOutcomeRun(aggregates);
        beforeClear.observe("step_started");
        new AssistantOutcomeRun(aggregates).finish("failed");
        aggregates.clear();
        beforeClear.finish("completed", "proposal");
        assert.equal(aggregates.snapshot().runs.count, 0);
        new AssistantOutcomeRun(aggregates).finish("completed");
        assert.equal(aggregates.snapshot().runs.count, 1);
        assert.equal(new AssistantOutcomeAggregates().snapshot().runs.count, 0);
    }
);

test(
    "started steps and their elapsed time survive interruption without counting twice",
    (context) => {
        let now = 100;
        context.mock.method(performance, "now", () => now);
        const aggregates = new AssistantOutcomeAggregates();
        const run = new AssistantOutcomeRun(aggregates);
        run.observe("step_started");
        now = 120;
        run.observe("step_finished");
        now = 130;
        run.observe("step_started");
        now = 150;
        run.finish("cancelled");
        run.finish("completed");
        run.observe("discovery_miss");
        assert.deepEqual(aggregates.snapshot().steps, { count: 2, durationMs: 40 });
        assert.equal(aggregates.snapshot().runs.durationMs, 50);
        assert.equal(aggregates.snapshot().runs.outcomes.cancelled, 1);
        assert.equal(aggregates.snapshot().discoveryMisses, 0);
    }
);

test(
    "observer failures are swallowed before returning to model or capability execution",
    () => {
        assert.doesNotThrow(
            () => observeAssistantOutcome(
                () => {
                    throw new Error("PRIVATE");
                },
                "step_started"
            )
        );
    }
);
