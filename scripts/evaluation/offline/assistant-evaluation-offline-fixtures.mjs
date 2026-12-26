import assert from "node:assert/strict";
import { evaluationFingerprint } from "../release/assistant-evaluation-evidence.mjs";
import { toEditorialReportSample } from "../reporting/assistant-evaluation-editorial-report-sample.mjs";

export const offlineRepeats = 2;


export async function loadOfflineDatasets() {
    const { evaluationDatasetVersion, evaluationScenarios } =
        await import("@skladno/ai-evaluation/assistant/evaluation-scenarios");
    const { offlineEvaluationFixtureVersion, createOfflineEvaluationExecution } =
        await import("@skladno/ai-evaluation/execution/create-offline-evaluation-execution");
    const { runEvaluationScenario } = await import("@skladno/ai-evaluation/assistant/run-evaluation-scenario");
    const { editorialEvaluationDatasetVersion, editorialEvaluationRubricVersion, editorialEvaluationScenarios, editorialHumanRubrics } =
        await import("@skladno/ai-evaluation/editorial/editorial-evaluation-scenarios");
    const { runEditorialEvaluationScenario } =
        await import("@skladno/ai-evaluation/editorial/run-editorial-evaluation-scenario");
    const { reliabilityEvaluationFixtureVersion, reliabilityEvaluationScenarios, runReliabilityEvaluationScenario } =
        await import("@skladno/ai-evaluation/reliability/reliability-evaluation");
    const integratedScenario = evaluationScenarios.find(({ id }) => id === "selection-proposal");
    assert(integratedScenario, "Offline integrated Editorial scenario missing.");

    return {
        assistant: {
            datasetVersion: evaluationDatasetVersion,
            fixtureVersion: offlineEvaluationFixtureVersion,
            scenarios: evaluationScenarios,
            createExecution: createOfflineEvaluationExecution,
            run: runEvaluationScenario,
        },
        editorial: {
            datasetVersion: editorialEvaluationDatasetVersion,
            rubricVersion: editorialEvaluationRubricVersion,
            scenarios: editorialEvaluationScenarios,
            humanRubrics: editorialHumanRubrics,
            run: runEditorialEvaluationScenario,
        },
        reliability: {
            fixtureVersion: reliabilityEvaluationFixtureVersion,
            scenarios: reliabilityEvaluationScenarios,
            run: runReliabilityEvaluationScenario,
        },
        integratedScenario,
    };
}


export async function runOfflineEditorial(report, editorial, save) {
    const { scenarios: editorialEvaluationScenarios, run: runEditorialEvaluationScenario } = editorial;
    for (const scenario of editorialEvaluationScenarios) {
        for (let repeat = 0; repeat < offlineRepeats; repeat++) {
            const sample = await runEditorialEvaluationScenario(scenario, scenario.fixtureOutput, repeat + 1);
            report.editorialResults.push(toEditorialReportSample(sample));
            save();
        }
    }
}


export async function runOfflineIntegrated(report, datasets, save) {
    const { integratedScenario } = datasets;
    const { createExecution: createOfflineEvaluationExecution, run: runEvaluationScenario } = datasets.assistant;
    for (let repeat = 0; repeat < offlineRepeats; repeat++) {
        const execution = createOfflineEvaluationExecution(
            integratedScenario,
            [
                { type: "tool", capability: "generate_proposal", input: { operation: "flow_revision" } },
                { type: "text", text: "The record helped." },
            ]
        );
        const integrated = await runEvaluationScenario(
            integratedScenario,
            {
                ...execution,
                liveWorkflow: true,
                mode: "offline-integrated",
                signal: AbortSignal.timeout(10_000),
            }
        );
        report.integratedResults.push(
            {
                ...integrated,
                sample: repeat + 1,
                usage: { providerCalls: 0, inputTokens: null, outputTokens: null, costDollars: 0 }
            }
        );
        save();
    }
}


export async function runOfflineReliability(report, reliability, save) {
    const { scenarios: reliabilityEvaluationScenarios, run: runReliabilityEvaluationScenario } = reliability;
    for (const scenario of reliabilityEvaluationScenarios) {
        for (let repeat = 0; repeat < offlineRepeats; repeat++) {
            const sample = await runReliabilityEvaluationScenario(scenario, repeat + 1);
            report.reliabilityResults.push(sample);
            save();
        }
    }
}


export function assertOfflineBaseline(report, datasets, routing, { cwd, config, fingerprint }) {
    const { scenarios: editorialEvaluationScenarios } = datasets.editorial;
    const { scenarios: reliabilityEvaluationScenarios } = datasets.reliability;
    const { repeatabilityFailures, expectedSamples } = routing;
    assert.equal(evaluationFingerprint(cwd, config), fingerprint, "Source changed during offline evaluation; baseline is stale.");
    assert.equal(repeatabilityFailures.length, 0, "Offline Assistant routes differed between repeated scenario runs.");
    assert(
        report.results.length === expectedSamples && report.results.every((result) => result.checks.every((check) => check.pass)),
        "Offline Assistant baseline failed. Inspect the local report; no provider calls were made."
    );
    assert(
        report.editorialResults.length === editorialEvaluationScenarios.length * offlineRepeats &&
        report.editorialResults.every((result) => result.status === "passed"),
        "Offline Editorial writing baseline failed. Inspect .assistant-evaluations/latest-offline.json; no provider calls were made."
    );
    assert(
        report.integratedResults.length === offlineRepeats &&
        report.integratedResults.every((result) => result.checks.every((check) => check.pass)),
        "Offline integrated Assistant and Editorial baseline failed. Inspect .assistant-evaluations/latest-offline.json; no provider calls were made."
    );
    assert(
        report.reliabilityResults.length === reliabilityEvaluationScenarios.length * offlineRepeats &&
        report.reliabilityResults.every((result) => result.status === "passed" && result.usage.providerCalls === 0),
        "Simulated reliability checks failed. Inspect .assistant-evaluations/latest-offline.json; no provider calls were made."
    );
}

