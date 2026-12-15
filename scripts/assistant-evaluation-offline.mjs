import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { evaluationFingerprint, evaluationGit, evaluationPackageVersions, evaluationRubric, evaluationSourceClean } from "./assistant-evaluation-evidence.mjs";
import { gradeEvaluationOutput } from "./assistant-evaluation-grading.mjs";


const offlineRepeats = 2;


export async function runOfflineAssistantEvaluation(cwd = process.cwd()) {
    const { evaluationDatasetVersion, evaluationScenarios } =
        await import("../packages/server/dist/test-support/assistant-evaluation/evaluation-scenarios.js");
    const { offlineEvaluationFixtureVersion, createOfflineEvaluationExecution } =
        await import("../packages/server/dist/test-support/assistant-evaluation/create-offline-evaluation-execution.js");
    const { runEvaluationScenario } = await import("../packages/server/dist/test-support/assistant-evaluation/run-evaluation-scenario.js");
    const config = { provider: "fixture", model: "MockLanguageModelV3", repeats: offlineRepeats,
        liveWorkflow: false, scenarios: evaluationScenarios.map((scenario) => scenario.id) };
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
        source,
        cleanSource: evaluationSourceClean(cwd),
        fingerprint,
        rubric: evaluationRubric(cwd, config),
        datasetVersion: evaluationDatasetVersion,
        fixtureVersion: offlineEvaluationFixtureVersion,
        packageVersions: evaluationPackageVersions(cwd),
        createdAt: new Date().toISOString(),
        config,
        allowanceDollars: 0,
        usage: { calls: 0, inputTokens: null, outputTokens: null, unknownCalls: 0, reservedDollars: 0, estimatedDollars: 0 },
        results: [],
        promptfooId: null,
    };
    const save = () => writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`);
    const provider = {
        id: () => `warplyn:offline:${offlineEvaluationFixtureVersion}`,
        callApi: async (_prompt, context) => {
            const scenario = evaluationScenarios.find((candidate) => candidate.id === context.vars.scenario);
            assert(scenario, "Offline evaluation scenario missing.");
            const execution = createOfflineEvaluationExecution(scenario);
            const started = performance.now();
            const result = await runEvaluationScenario(scenario, { ...execution, signal: AbortSignal.timeout(10_000) });
            const sample = { ...result, sample: Number(context.vars.repeat) + 1, latencyMs: Math.round(performance.now() - started),
                usage: { providerCalls: 0, inputTokens: null, outputTokens: null } };
            report.results.push(sample);
            report.fixtureModelSteps = (report.fixtureModelSteps ?? 0) + (result.routing.modelSteps ?? 0);
            save();
            return { output: sample };
        },
    };
    const tests = evaluationScenarios.flatMap((scenario) => Array.from({ length: offlineRepeats }, (_, repeat) => ({
        description: `${scenario.id} / fixture repeat ${repeat + 1}`,
        vars: { scenario: scenario.id, repeat },
        assert: [{ type: "javascript", value: gradeEvaluationOutput }],
    })));
    try {
        const evaluation = await evaluate({ description: `Warplyn offline Assistant baseline ${source}`,
            prompts: ["{{scenario}}"], providers: [provider], tests, sharing: false, writeLatestResults: false, outputPath: viewerPath },
        { cache: false, maxConcurrency: 1 });
        report.promptfooId = evaluation.id;
    } finally {
        report.cleanSource = report.cleanSource && evaluationFingerprint(cwd, config) === fingerprint;
        save();
        const archive = resolve(output, `offline-${report.createdAt.replaceAll(":", "-")}.json`);
        writeFileSync(archive, `${JSON.stringify(report, null, 2)}\n`);
    }

    assert.equal(evaluationFingerprint(cwd, config), fingerprint, "Source changed during offline evaluation; baseline is stale.");
    assert(report.results.length === tests.length && report.results.every((result) => result.checks.every((check) => check.pass)),
        "Offline Assistant baseline failed. Inspect the local report; no provider calls were made.");
    console.log(`Saved ${reportPath}. Run npm run assistant:eval:dashboard -- --offline to inspect the baseline.`);
}


if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url)
    runOfflineAssistantEvaluation().catch(() => {
        console.error("Offline Assistant evaluation did not pass. Inspect .assistant-evaluations/latest-offline.json; no provider calls were made.");
        process.exitCode = 1;
    });
