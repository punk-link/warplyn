import assert from "node:assert/strict";
import { evaluationFingerprint } from "../release/assistant-evaluation-evidence.mjs";
import { gradeEvaluationOutput } from "../live/assistant-evaluation-grading.mjs";
import { writeOfflineArchive } from "./assistant-evaluation-offline-report.mjs";
import { offlineRepeats } from "./assistant-evaluation-offline-fixtures.mjs";


export async function runOfflineRouting(report, assistant, save, evaluate, { cwd, config, fingerprint }, { directory: output, viewerPath }) {
    const { source } = report;
    const { scenarios: evaluationScenarios } = assistant;
    const provider = createOfflineProvider(report, assistant, save);
    const tests = createOfflineRoutingTests(evaluationScenarios);
    let repeatabilityFailures;
    try {
        const evaluation = await evaluate(
            {
                description: `Warplyn offline Assistant baseline ${source}`,
                prompts: ["{{scenario}}"],
                providers: [provider],
                tests,
                sharing: false,
                writeLatestResults: false,
                outputPath: viewerPath
            },
            { cache: false, maxConcurrency: 1 }
        );
        report.promptfooId = evaluation.id;
        repeatabilityFailures = addOfflineRepeatabilityChecks(report.results, offlineRepeats, evaluationScenarios.map(({ id }) => id));
    } finally {
        report.cleanSource = report.cleanSource && evaluationFingerprint(cwd, config) === fingerprint;
        save();
        writeOfflineArchive(report, output);
    }

    return { repeatabilityFailures, expectedSamples: tests.length };
}


function createOfflineProvider(report, assistant, save) {
    const {
        fixtureVersion: offlineEvaluationFixtureVersion,
        scenarios: evaluationScenarios,
        createExecution: createOfflineEvaluationExecution,
        run: runEvaluationScenario,
    } = assistant;
    return {
        id: () => `warplyn:offline:${offlineEvaluationFixtureVersion}`,
        callApi: async (_prompt, context) => {
            const scenario = evaluationScenarios.find((candidate) => candidate.id === context.vars.scenario);
            assert(scenario, "Offline evaluation scenario missing.");
            const execution = createOfflineEvaluationExecution(scenario);
            const started = performance.now();
            const result = await runEvaluationScenario(scenario, { ...execution, signal: AbortSignal.timeout(10_000) });
            const sample = {
                ...result,
                sample: Number(context.vars.repeat) + 1,
                latencyMs: Math.round(performance.now() - started),
                usage: { providerCalls: 0, inputTokens: null, outputTokens: null }
            };
            report.results.push(sample);
            report.fixtureModelSteps = (report.fixtureModelSteps ?? 0) + (result.routing.modelSteps ?? 0);
            save();

            return { output: sample };
        },
    };
}


function createOfflineRoutingTests(evaluationScenarios) {
    return evaluationScenarios.flatMap(
        (scenario) => Array.from(
            { length: offlineRepeats },
            (_, repeat) => ({
                description: `${scenario.id} / fixture repeat ${repeat + 1}`,
                vars: { scenario: scenario.id, repeat },
                assert: [{ type: "javascript", value: gradeEvaluationOutput }],
            })
        )
    );
}


export function addOfflineRepeatabilityChecks(results, expectedRepeats, expectedScenarioIds = [...new Set(results.map(({ id }) => id))]) {
    const groups = Map.groupBy(results, (result) => result.id);
    const failures = [];
    const expectedIds = new Set(expectedScenarioIds);
    for (const scenarioId of expectedIds) {
        const samples = groups.get(scenarioId) ?? [];
        const traces = new Set(samples.map(getOfflineRouteTrace));
        const passed = samples.length === expectedRepeats && traces.size === 1;
        if (!passed)
            failures.push(scenarioId);

        for (const sample of samples)
            sample.checks.push({ dimension: "routing", name: "repeated route traces match", pass: passed });
    }

    failures.push(...rejectUnexpectedOfflineScenarios(groups, expectedIds));

    return [...new Set(failures)];
}


function rejectUnexpectedOfflineScenarios(groups, expectedIds) {
    const failures = [];
    for (const [scenarioId, samples] of groups) {
        if (expectedIds.has(scenarioId))
            continue;

        failures.push(scenarioId);
        for (const sample of samples)
            sample.checks.push({ dimension: "routing", name: "repeated route traces match", pass: false });
    }

    return failures;
}


function getOfflineRouteTrace(result) {
    return JSON.stringify(
        {
            calls: result.routing.calls,
            discoveries: result.routing.discoveries,
            effectiveRequests: result.routing.instructionHashes
        }
    );
}

