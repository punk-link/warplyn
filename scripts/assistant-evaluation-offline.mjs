import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { evaluationFingerprint, evaluationGit, evaluationPackageVersions, evaluationRubric, evaluationSourceClean } from "./assistant-evaluation-evidence.mjs";
import { gradeEvaluationOutput } from "./assistant-evaluation-grading.mjs";
import { summarizeEvaluationOutcomes } from "./assistant-evaluation-outcomes.mjs";
import { evaluationSuiteMapVersion } from "./assistant-evaluation-impact.mjs";


const offlineRepeats = 2;


export async function runOfflineAssistantEvaluation(cwd = process.cwd()) {
    const { evaluationDatasetVersion, evaluationScenarios } =
        await import("../packages/server/dist/test-support/assistant-evaluation/evaluation-scenarios.js");
    const { offlineEvaluationFixtureVersion, createOfflineEvaluationExecution } =
        await import("../packages/server/dist/test-support/assistant-evaluation/create-offline-evaluation-execution.js");
    const { runEvaluationScenario } = await import("../packages/server/dist/test-support/assistant-evaluation/run-evaluation-scenario.js");
    const { editorialEvaluationDatasetVersion, editorialEvaluationRubricVersion, editorialEvaluationScenarios, editorialHumanRubrics } =
        await import("../packages/server/dist/test-support/assistant-evaluation/editorial-evaluation-scenarios.js");
    const { runEditorialEvaluationScenario } = await import("../packages/server/dist/test-support/assistant-evaluation/run-editorial-evaluation-scenario.js");
    const { reliabilityEvaluationFixtureVersion, reliabilityEvaluationScenarios, runReliabilityEvaluationScenario } =
        await import("../packages/server/dist/test-support/assistant-evaluation/reliability-evaluation.js");
    const integratedScenario = evaluationScenarios.find(({ id }) => id === "selection-proposal");
    assert(integratedScenario, "Offline integrated Editorial scenario missing.");
    const config = {
        provider: "fixture",
        model: "MockLanguageModelV3",
        repeats: offlineRepeats,
        liveWorkflow: false,
        scenarios: evaluationScenarios.map((scenario) => scenario.id)
    };
    const source = evaluationGit(cwd, "rev-parse", "HEAD");
    const fingerprint = evaluationFingerprint(cwd, config);
    const output = resolve(cwd, ".assistant-evaluations");
    const reportPath = resolve(output, "latest-offline.json");
    const viewerPath = resolve(output, "promptfoo-offline.html");
    mkdirSync(output, { recursive: true });
    process.env.PROMPTFOO_DISABLE_TELEMETRY = "true";
    process.env.PROMPTFOO_DISABLE_UPDATE = "true";
    process.env.PROMPTFOO_CONFIG_DIR = resolve(output, "promptfoo");
    const { evaluate } = await import("promptfoo");
    const report = {
        evaluationReportVersion: 2,
        suiteMapVersion: evaluationSuiteMapVersion,
        source,
        cleanSource: evaluationSourceClean(cwd),
        fingerprint,
        rubric: evaluationRubric(cwd, config),
        datasetVersion: evaluationDatasetVersion,
        fixtureVersion: offlineEvaluationFixtureVersion,
        packageVersions: evaluationPackageVersions(cwd),
        createdAt: new Date().toISOString(),
        config,
        samplePlan: {
            assistantRouting: createOfflineSamplePlan(
                evaluationScenarios,
                ({ outcome }) => outcome === "failed" ? "failed" : "completed"
            ),
            editorialWriting: createOfflineSamplePlan(editorialEvaluationScenarios, () => "passed"),
            simulatedReliability: createOfflineSamplePlan(reliabilityEvaluationScenarios, () => "passed"),
            integratedOutcomes: createOfflineSamplePlan([integratedScenario], () => "completed"),
        },
        editorialDatasetVersion: editorialEvaluationDatasetVersion,
        editorialRubricVersion: editorialEvaluationRubricVersion,
        reliabilityFixtureVersion: reliabilityEvaluationFixtureVersion,
        editorialHumanRubrics,
        allowanceDollars: 0,
        usage: { calls: 0, inputTokens: null, outputTokens: null, unknownCalls: 0, reservedDollars: 0, estimatedDollars: 0 },
        results: [],
        editorialResults: [],
        reliabilityResults: [],
        integratedResults: [],
        outcomes: { routing: {}, writing: {}, reliability: {}, integrated: {} },
        promptfooId: null,
    };
    const save = () => {
        report.outcomes = summarizeEvaluationOutcomes(
            {
                routingSamples: report.results,
                writingSamples: report.editorialResults,
                reliabilitySamples: report.reliabilityResults,
                integratedSamples: report.integratedResults
            },
            { offline: true }
        );
        writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`);
    };
    const provider = {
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
    const tests = evaluationScenarios.flatMap(
        (scenario) => Array.from(
            { length: offlineRepeats },
            (_, repeat) => ({
                description: `${scenario.id} / fixture repeat ${repeat + 1}`,
                vars: { scenario: scenario.id, repeat },
                assert: [{ type: "javascript", value: gradeEvaluationOutput }],
            })
        )
    );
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
        const archive = resolve(output, `offline-${report.createdAt.replaceAll(":", "-")}.json`);
        writeFileSync(archive, `${JSON.stringify(report, null, 2)}\n`);
    }

    for (const scenario of editorialEvaluationScenarios) {
        for (let repeat = 0; repeat < offlineRepeats; repeat++) {
            const sample = await runEditorialEvaluationScenario(scenario, scenario.fixtureOutput, repeat + 1);
            report.editorialResults.push(sample);
            save();
        }
    }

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

    for (const scenario of reliabilityEvaluationScenarios) {
        for (let repeat = 0; repeat < offlineRepeats; repeat++) {
            const sample = await runReliabilityEvaluationScenario(scenario, repeat + 1);
            report.reliabilityResults.push(sample);
            save();
        }
    }

    const archive = resolve(output, `offline-${report.createdAt.replaceAll(":", "-")}.json`);
    writeFileSync(archive, `${JSON.stringify(report, null, 2)}\n`);
    assert.equal(evaluationFingerprint(cwd, config), fingerprint, "Source changed during offline evaluation; baseline is stale.");
    assert.equal(repeatabilityFailures.length, 0, "Offline Assistant routes differed between repeated scenario runs.");
    assert(
        report.results.length === tests.length && report.results.every((result) => result.checks.every((check) => check.pass)),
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
    console.log(`Saved ${reportPath}. Run npm run assistant:eval:dashboard -- --offline to inspect the baseline.`);
}


function createOfflineSamplePlan(scenarios, getExpectedStatus) {
    const scenarioIds = scenarios.map(({ id }) => id);
    return {
        scenarioIds,
        repeatCount: offlineRepeats,
        expectedSamples: scenarioIds.length * offlineRepeats,
        expectedStatuses: Object.fromEntries(scenarios.map((scenario) => [scenario.id, getExpectedStatus(scenario)])),
    };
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

    for (const [scenarioId, samples] of groups) {
        if (expectedIds.has(scenarioId))
            continue;

        failures.push(scenarioId);
        for (const sample of samples)
            sample.checks.push({ dimension: "routing", name: "repeated route traces match", pass: false });
    }

    return [...new Set(failures)];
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


if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url)
    runOfflineAssistantEvaluation().catch(
        () => {
            console.error("Offline Assistant evaluation did not pass. Inspect .assistant-evaluations/latest-offline.json; no provider calls were made.");
            process.exitCode = 1;
        }
    );
