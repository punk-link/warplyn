import { loadEvaluationPromptfoo } from "../live/assistant-evaluation-promptfoo.mjs";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { evaluationFingerprint, evaluationGit } from "../release/assistant-evaluation-evidence.mjs";
import {
    offlineRepeats,
    loadOfflineDatasets,
    runOfflineEditorial,
    runOfflineIntegrated,
    runOfflineReliability,
    assertOfflineBaseline,
} from "./assistant-evaluation-offline-fixtures.mjs";
import { createOfflineReport, createOfflineReportWriter, writeOfflineArchive } from "./assistant-evaluation-offline-report.mjs";
import { runOfflineRouting } from "./assistant-evaluation-offline-routing.mjs";

export { addOfflineRepeatabilityChecks } from "./assistant-evaluation-offline-routing.mjs";


export async function runOfflineAssistantEvaluation(cwd = process.cwd()) {
    const datasets = await loadOfflineDatasets();
    const config = createOfflineConfig(datasets.assistant.scenarios);
    const source = evaluationGit(cwd, "rev-parse", "HEAD");
    const fingerprint = evaluationFingerprint(cwd, config);
    const paths = createOfflineOutput(cwd);
    const evaluate = await loadEvaluationPromptfoo(paths.directory);
    const report = createOfflineReport(cwd, config, datasets, { source, fingerprint });
    const save = createOfflineReportWriter(report, paths.reportPath);
    const evidence = { cwd, config, fingerprint };
    const routing = await runOfflineRouting(report, datasets.assistant, save, evaluate, evidence, paths);
    await runOfflineEditorial(report, datasets.editorial, save);
    await runOfflineIntegrated(report, datasets, save);
    await runOfflineReliability(report, datasets.reliability, save);
    writeOfflineArchive(report, paths.directory);
    assertOfflineBaseline(report, datasets, routing, evidence);
    console.log(`Saved ${paths.reportPath}. Run npm run assistant:eval:dashboard -- --offline to inspect the baseline.`);
}


function createOfflineConfig(evaluationScenarios) {
    return {
        provider: "fixture",
        model: "MockLanguageModelV3",
        repeats: offlineRepeats,
        liveWorkflow: false,
        scenarios: evaluationScenarios.map((scenario) => scenario.id)
    };
}


function createOfflineOutput(cwd) {
    const directory = resolve(cwd, ".assistant-evaluations");
    const reportPath = resolve(directory, "latest-offline.json");
    const viewerPath = resolve(directory, "promptfoo-offline.html");
    mkdirSync(directory, { recursive: true });

    return { directory, reportPath, viewerPath };
}


if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url)
    runOfflineAssistantEvaluation().catch(
        () => {
            console.error("Offline Assistant evaluation did not pass. Inspect .assistant-evaluations/latest-offline.json; no provider calls were made.");
            process.exitCode = 1;
        }
    );
