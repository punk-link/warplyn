import assert from "node:assert/strict";
import { gradeEvaluationOutput } from "./assistant-evaluation-grading.mjs";


export function createLiveSamplePlan(selected, config) {
    const repeatCounts = Object.fromEntries(
        selected.map(
            ({ id }) => {
                const repeats = config.repeatScenarios.includes(id) ? Math.max(2, config.repeats) : config.repeats;
                return [id, repeats];
            }
        )
    );
    const expectedSamples = Object.values(repeatCounts).reduce((total, repeats) => total + repeats, 0);
    return { liveSamples: { repeatCounts, expectedSamples } };
}


export function createLiveProvider(execution, selected, runEvaluationScenario, report, save) {
    return {
        id: () => `warplyn:${execution.config.provider}:${execution.config.model}`,
        callApi: async (_prompt, context) => {
            const scenario = selected.find((candidate) => candidate.id === context.vars.scenario);
            assert(scenario, "Evaluation scenario missing.");
            const sample = execution.budget.exhausted
                ? skippedLiveSample(scenario)
                : await executeLiveSample(execution, scenario, Number(context.vars.repeat) + 1, runEvaluationScenario);
            report.results.push(sample);
            save();

            return { output: sample };
        },
    };
}


function skippedLiveSample(scenario) {
    return {
        id: scenario.id,
        category: scenario.category,
        mode: "not-run",
        status: "skipped",
        checks: [{ dimension: "completion", name: "Budget or usage unresolved; case not run", pass: false }],
        routing: { calls: [], discoveries: [], instructionHashes: [] },
        text: "",
        artifacts: [],
        latencyMs: 0
    };
}


async function executeLiveSample(execution, scenario, sampleNumber, runEvaluationScenario) {
    const started = performance.now();
    const usageBefore = { ...execution.budget.usage };
    const result = await runEvaluationScenario(
        scenario,
        {
            engine: execution.engine,
            agent: execution.agent,
            verifier: execution.verifier,
            telemetry: execution.telemetry,
            telemetryEvents: execution.telemetryEvents,
            modelCalls: execution.modelCalls,
            modelStepCount: execution.modelStepCount,
            liveWorkflow: execution.config.liveWorkflow,
            signal: AbortSignal.timeout(120_000)
        }
    );
    const usage = Object.fromEntries(Object.entries(execution.budget.usage).map(([key, value]) => [key, value - usageBefore[key]]));
    const sample = {
        ...result,
        sample: sampleNumber,
        category: scenario.category,
        latencyMs: Math.round(performance.now() - started),
        usage
    };

    return sample;
}


export function createLiveTests(selected, config) {
    const repeatsFor = (id) => config.repeatScenarios.includes(id) ? Math.max(2, config.repeats) : config.repeats;
    return selected.flatMap(
        (scenario) => Array.from(
            { length: repeatsFor(scenario.id) },
            (_, repeat) => ({
                description: `${scenario.id} / sample ${repeat + 1}`,
                vars: { scenario: scenario.id, repeat },
                assert: [{ type: "javascript", value: gradeEvaluationOutput }],
            })
        )
    );
}

