import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { loadEvaluationPromptfoo } from "./assistant-evaluation-promptfoo.mjs";
import { createLiveIdentity, createLiveOutput, createLiveReport, createLiveReportWriter, performLiveEvaluation } from "./assistant-evaluation-live-report.mjs";
import { createLiveProvider, createLiveTests } from "./assistant-evaluation-live-provider.mjs";

export { createLiveSamplePlan } from "./assistant-evaluation-live-provider.mjs";


export async function runAssistantEvaluation(args = process.argv.slice(2), cwd = process.cwd()) {
    const values = parseEvaluationArguments(args);
    const configuration = await loadLiveConfiguration(values.config, cwd);
    printLiveEstimate(configuration.config);
    if (values.estimate)
        return;

    const {
        execution, selected, evaluationScenarios, evaluationDatasetVersion, runEvaluationScenario,
    } = await prepareLiveSession(configuration, Number(values.budget));
    const identity = createLiveIdentity(cwd, execution.config);
    const paths = createLiveOutput(cwd, selected, evaluationScenarios);
    const evaluate = await loadEvaluationPromptfoo(paths.directory);
    const report = createLiveReport(cwd, execution, identity, evaluationDatasetVersion, Number(values.budget), selected);
    const save = createLiveReportWriter(report, paths.reportPath);
    printLiveRun(execution, selected, paths.fullSuite, values.budget);
    const provider = createLiveProvider(execution, selected, runEvaluationScenario, report, save);
    const tests = createLiveTests(selected, execution.config);
    await performLiveEvaluation(evaluate, provider, tests, report, save, { cwd, execution, identity, paths });
    console.log(`Saved ${paths.reportPath}. Run npm run assistant:eval:dashboard${paths.fullSuite ? "" : " -- --targeted"} to inspect results.`);
}


function parseEvaluationArguments(args) {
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
    return values;
}


async function loadLiveConfiguration(configPath, cwd) {
    const { createEvaluationExecution, parseEvaluationConfiguration } =
        await import("@skladno/ai-evaluation/execution/create-evaluation-execution");
    const config = parseEvaluationConfiguration(JSON.parse(readFileSync(resolve(cwd, configPath), "utf8")));
    return { config, createEvaluationExecution };
}


function printLiveEstimate(config) {
    const estimatedMaximum = config.maxCalls *
        (config.maxInputBytes * config.inputPerMillion + config.maxOutputTokens * config.outputPerMillion) / 1_000_000;
    console.log(
        `Conservative configured maximum: $${estimatedMaximum.toFixed(4)} before provider-specific fees. ` +
        "This uses input bytes as the input-token upper estimate, not measured token counts."
    );
}


async function prepareLiveSession({ config, createEvaluationExecution }, allowanceDollars) {
    const { evaluationDatasetVersion, evaluationScenarios } =
        await import("@skladno/ai-evaluation/assistant/evaluation-scenarios");
    const { runEvaluationScenario } = await import("@skladno/ai-evaluation/assistant/run-evaluation-scenario");
    const execution = createEvaluationExecution(config, allowanceDollars, process.env.WARPLYN_EVAL_API_KEY);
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

    return { execution, selected, evaluationScenarios, evaluationDatasetVersion, runEvaluationScenario };
}


function printLiveRun(execution, selected, fullSuite, budget) {
    const repeatsFor = (id) => execution.config.repeatScenarios.includes(id) ? Math.max(2, execution.config.repeats) : execution.config.repeats;
    console.log(
        `Running ${fullSuite ? "full suite" : "targeted retest"}: ` +
        `${selected.reduce((sum, scenario) => sum + repeatsFor(scenario.id), 0)} samples serially. Maximum allowance: $${budget}. ` +
        "Input-byte and output-token reservations are conservative estimates; provider billing remains authoritative."
    );
}


if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url)
    runAssistantEvaluation().catch(
        () => {
            console.error(
                "Assistant evaluation did not pass. Check local configuration and .assistant-evaluations/latest.json; no raw provider error is printed.",
            );
            process.exitCode = 1;
        }
    );
