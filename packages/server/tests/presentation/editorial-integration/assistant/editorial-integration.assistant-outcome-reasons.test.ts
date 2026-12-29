import assert from "node:assert/strict";
import test from "node:test";
import type { TelemetryEvent } from "@skladno/shared";
import { ModelExecutionError } from "../../../../src/application/model-execution/errors/model-execution-error.js";
import { AssistantOutcomeAggregates } from "../../../../src/application/assistant/outcomes/assistant-outcome-aggregates.js";
import { AssistantOutcomeRun } from "../../../../src/application/assistant/outcomes/assistant-outcome-run.js";
import { withService } from "../editorial-integration.test-utils.js";
import { consumeOutcomes, discoveryLoopEngine, outcomeEngine, prepareOutcomeRequest } from "./assistant-outcomes.test-utils.js";

// Product scenarios: cross-cutting.assistant-local-outcomes
test(
    "actual SDK step ends precede completion and preserve stage telemetry even if the local observer throws",
    async () => {
        for (const throwing of [false, true]) {
            const telemetry: TelemetryEvent[] = [];
            const trace: string[] = [];
            const { engine } = discoveryLoopEngine(true, { beginCapture: () => (event) => telemetry.push(event) });
            for await (const event of engine.streamAssistant(
                {
                    message: "Synthetic",
                    article: "",
                    scope: "article",
                    instructions: [],
                    history: [],
                    skills: [],
                    tools: [],
                    observeOutcome: (observation) => {
                        trace.push(observation);
                        if (throwing)
                            throw new Error("PRIVATE-recording-error");
                    },
                },
                new AbortController().signal
            )) {
                if (event.type === "completed")
                    trace.push("completed");
            }

            assert.deepEqual(trace, ["step_started", "step_finished", "completed"]);
            const finished = telemetry.filter(
                (event) => event.kind === "ai_stage_finished" &&
                event.stage === "assistant_step" && event.outcome === "completed"
            );
            assert.equal(finished.length, 1);
        }
    }
);

for (const reason of ["invalid_output", "incomplete_stream", "missing_completion", "generic"] as const) {
    test(
        `retained partial Findings preserve the bounded ${reason} reason`,
        async () => {
            const engine = outcomeEngine(
                async function* () {
                    yield {
                        type: "fact_check_progress",
                        factCheck: {
                            findings: [{ claim: "Synthetic claim", status: "supported", rationale: "Synthetic", uncertainty: "Low", sources: [] }],
                            incomplete: true,
                        }
                    };
                    if (reason === "generic")
                        throw new Error("PRIVATE-error");

                    if (reason !== "missing_completion")
                        throw new ModelExecutionError(reason, "PRIVATE-error");
                }
            );
            const telemetry: TelemetryEvent[] = [];
            await withService(
                engine,
                async (_url, persistence, services) => {
                    const request = prepareOutcomeRequest(services);
                    const events = await consumeOutcomes(services, request);
                    assert.equal(events.at(-1)?.type, "completed");
                    assert.equal(persistence.factChecks.listFactChecks(request.articleId)[0]?.incomplete, true);
                    const report = services.assistant.outcomes.snapshot();
                    assert.equal(report.artifacts.partial_findings, 1);
                    assert.equal(report.runs.outcomes[reason === "generic" ? "failed" : "validation_failure"], 1);
                    assert.ok(!JSON.stringify(report).includes("PRIVATE"));
                },
                true,
                undefined,
                { beginCapture: () => (event) => telemetry.push(event) }
            );
            const terminals = telemetry.filter((event) => event.kind === "ai_operation_finished");
            assert.equal(terminals.length, 1);
            assert.equal(terminals[0]?.outcome, "completed");
            assert.equal(terminals[0]?.assistant?.artifact, "partial_findings");
            assert.equal(terminals[0]?.assistant?.outcome, reason === "generic" ? "failed" : "validation_failure");
        }
    );
}

test(
    "retained validation reasons preserve cancellation, exhaustion and completion failure precedence",
    () => {
        for (const higher of ["cancelled", "step_exhaustion", "completion_failure"] as const) {
            const aggregates = new AssistantOutcomeAggregates();
            const run = new AssistantOutcomeRun(aggregates);
            run.observe("interrupted");
            run.observe("validation_failed");
            if (higher === "step_exhaustion")
                run.observe("step_exhaustion");

            if (higher === "completion_failure")
                run.observe("completion_started");

            run.complete("partial_findings", higher === "cancelled");
            assert.equal(aggregates.snapshot().runs.outcomes[higher], 1);
        }
    }
);
