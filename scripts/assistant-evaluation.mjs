import assert from "node:assert/strict";
import { gradeEvaluationOutput } from "./assistant-evaluation-grading.mjs";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { evaluationFingerprint, evaluationGit, evaluationPackageVersions, evaluationRubric, evaluationSourceClean } from "./assistant-evaluation-evidence.mjs";
import { evaluationSuiteMapVersion } from "./assistant-evaluation-impact.mjs";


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


export async function runAssistantEvaluation(args = process.argv.slice(2), cwd = process.cwd()) {
    const { values } = parseArgs(
        {
            args,
            options: {
                live: { type: "boolean" },
                estimate: { type: "boolean" },
                config: { type: "string" },
                budget: { type: "string" },
            }
        }
    );
    assert(
        values.config && (values.estimate || values.live && values.budget),
        "Live calls require --live --config <local-config.json> --budget <USD>. Use assistant:eval:check for offline checks."
    );
    const { createEvaluationExecution, parseEvaluationConfiguration } =
        await import("../packages/server/dist/test-support/assistant-evaluation/create-evaluation-execution.js");
    const config = parseEvaluationConfiguration(JSON.parse(readFileSync(resolve(cwd, values.config), "utf8")));
    const estimatedMaximum = config.maxCalls *
        (config.maxInputBytes * config.inputPerMillion + config.maxOutputTokens * config.outputPerMillion) / 1_000_000;
    console.log(
        `Conservative configured maximum: $${estimatedMaximum.toFixed(4)} before provider-specific fees. ` +
        "This uses input bytes as the input-token upper estimate, not measured token counts."
    );
    if (values.estimate)
        return;

    const { evaluationDatasetVersion, evaluationScenarios } = await import("../packages/server/dist/test-support/assistant-evaluation/evaluation-scenarios.js");
    const { runEvaluationScenario } = await import("../packages/server/dist/test-support/assistant-evaluation/run-evaluation-scenario.js");
    const execution = createEvaluationExecution(config, Number(values.budget), process.env.WARPLYN_EVAL_API_KEY);
    const selected = execution.config.scenarios.map(
        (id) => {
            const scenario = evaluationScenarios.find((candidate) => candidate.id === id);
            assert(scenario, `Unknown scenario: ${id}`);
            assert(!scenario.offlineOnly, `Scenario ${id} is a deterministic fixture case; it cannot be run against a live model.`);

            return scenario;
        }
    );
    assert.equal(new Set(execution.config.scenarios).size, selected.length, "Scenario IDs must be unique. Use repeats for independent samples.");
    assert(execution.config.repeatScenarios.every((id) => execution.config.scenarios.includes(id)), "Repeated scenarios must be selected.");
    const source = evaluationGit(cwd, "rev-parse", "HEAD");
    const cleanSource = evaluationSourceClean(cwd);
    const fingerprint = evaluationFingerprint(cwd, execution.config);
    const output = resolve(cwd, ".assistant-evaluations");
    const fullSuite = selected.length === evaluationScenarios.filter((scenario) => !scenario.offlineOnly).length;
    const reportPath = resolve(output, fullSuite ? "latest.json" : "latest-targeted.json");
    const viewerPath = resolve(output, fullSuite ? "promptfoo.html" : "promptfoo-targeted.html");
    mkdirSync(output, { recursive: true });
    process.env.PROMPTFOO_DISABLE_TELEMETRY = "true";
    process.env.PROMPTFOO_DISABLE_UPDATE = "true";
    process.env.PROMPTFOO_CONFIG_DIR = resolve(output, "promptfoo");
    const { evaluate } = await import("promptfoo");
    const repeatsFor = (id) => execution.config.repeatScenarios.includes(id) ? Math.max(2, execution.config.repeats) : execution.config.repeats;
    const samplePlan = createLiveSamplePlan(selected, execution.config);
    const report = {
        evaluationReportVersion: 2,
        suiteMapVersion: evaluationSuiteMapVersion,
        source,
        cleanSource,
        fingerprint,
        rubric: evaluationRubric(cwd, execution.config),
        datasetVersion: evaluationDatasetVersion,
        packageVersions: evaluationPackageVersions(cwd),
        createdAt: new Date().toISOString(),
        config: execution.config,
        allowanceDollars: Number(values.budget),
        samplePlan,
        usage: execution.budget.usage,
        results: [],
        promptfooId: null
    };
    const save = () => writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`);
    console.log(
        `Running ${fullSuite ? "full suite" : "targeted retest"}: ` +
        `${selected.reduce((sum, scenario) => sum + repeatsFor(scenario.id), 0)} samples serially. Maximum allowance: $${values.budget}. ` +
        "Input-byte and output-token reservations are conservative estimates; provider billing remains authoritative."
    );
    const provider = {
        id: () => `warplyn:${execution.config.provider}:${execution.config.model}`,
        callApi: async (_prompt, context) => {
            const scenario = selected.find((candidate) => candidate.id === context.vars.scenario);
            assert(scenario, "Evaluation scenario missing.");
            if (execution.budget.exhausted) {
                const skipped = {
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
                report.results.push(skipped);
                save();

                return { output: skipped };
            }

            const started = performance.now();
            const usageBefore = { ...execution.budget.usage };
            const result = await runEvaluationScenario(
                scenario,
                {
                    engine: execution.engine,
                    verifier: execution.verifier,
                    liveWorkflow: execution.config.liveWorkflow,
                    signal: AbortSignal.timeout(120_000)
                }
            );
            const usage = Object.fromEntries(Object.entries(execution.budget.usage).map(([key, value]) => [key, value - usageBefore[key]]));
            const sample = {
                ...result,
                sample: Number(context.vars.repeat) + 1,
                category: scenario.category,
                latencyMs: Math.round(performance.now() - started),
                usage
            };
            report.results.push(sample);
            save();

            return { output: sample };
        },
    };
    const tests = selected.flatMap(
        (scenario) => Array.from(
            { length: repeatsFor(scenario.id) },
            (_, repeat) => ({
                description: `${scenario.id} / sample ${repeat + 1}`,
                vars: { scenario: scenario.id, repeat },
                assert: [{ type: "javascript", value: gradeEvaluationOutput }],
            })
        )
    );
    try {
        const evaluation = await evaluate(
            {
                description: `Warplyn Assistant ${source}`,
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
    } finally {
        report.cleanSource = report.cleanSource && evaluationFingerprint(cwd, execution.config) === fingerprint;
        save();
        const archive = resolve(output, `${report.createdAt.replaceAll(":", "-")}.json`);
        writeFileSync(archive, `${JSON.stringify(report, null, 2)}\n`);
    }

    assert.equal(evaluationFingerprint(cwd, execution.config), fingerprint, "Source changed during evaluation; evidence is stale.");
    assert(
        report.results.length === tests.length && report.results.every((result) => result.checks.every((check) => check.pass)),
        "Some Assistant scenarios failed. Inspect the local report before release."
    );
    console.log(`Saved ${reportPath}. Run npm run assistant:eval:dashboard${fullSuite ? "" : " -- --targeted"} to inspect results.`);
}


if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url)
    runAssistantEvaluation().catch(
        () => {
            console.error("Assistant evaluation did not pass. Check local configuration and .assistant-evaluations/latest.json; no raw provider error is printed.");
            process.exitCode = 1;
        }
    );
