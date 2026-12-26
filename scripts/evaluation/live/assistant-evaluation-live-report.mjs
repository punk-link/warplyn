import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import {
    evaluationFingerprint,
    evaluationGit,
    evaluationPackageVersions,
    evaluationRubric,
    evaluationSourceClean,
} from "../release/assistant-evaluation-evidence.mjs";
import { evaluationSuiteMapVersion } from "../release/assistant-evaluation-impact.mjs";
import { createLiveSamplePlan } from "./assistant-evaluation-live-provider.mjs";


export function createLiveIdentity(cwd, config) {
    const source = evaluationGit(cwd, "rev-parse", "HEAD");
    const cleanSource = evaluationSourceClean(cwd);
    const fingerprint = evaluationFingerprint(cwd, config);

    return { source, cleanSource, fingerprint };
}


export function createLiveOutput(cwd, selected, evaluationScenarios) {
    const output = resolve(cwd, ".assistant-evaluations");
    const fullSuite = selected.length === evaluationScenarios.filter((scenario) => !scenario.offlineOnly).length;
    const reportPath = resolve(output, fullSuite ? "latest.json" : "latest-targeted.json");
    const viewerPath = resolve(output, fullSuite ? "promptfoo.html" : "promptfoo-targeted.html");
    mkdirSync(output, { recursive: true });

    return { directory: output, reportPath, viewerPath, fullSuite };
}


export function createLiveReport(cwd, execution, { source, cleanSource, fingerprint }, evaluationDatasetVersion, allowanceDollars, selected) {
    const samplePlan = createLiveSamplePlan(selected, execution.config);
    return {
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
        allowanceDollars: allowanceDollars,
        samplePlan,
        usage: execution.budget.usage,
        results: [],
        promptfooId: null
    };
}


export function createLiveReportWriter(report, reportPath) {
    return () => writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`);
}


function writeLiveArchive(report, output) {
    const archive = resolve(output, `${report.createdAt.replaceAll(":", "-")}.json`);
    writeFileSync(archive, `${JSON.stringify(report, null, 2)}\n`);
}


export async function performLiveEvaluation(evaluate, provider, tests, report, save, { cwd, execution, identity, paths }) {
    const { source, fingerprint } = identity;
    const { directory: output, viewerPath } = paths;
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
        writeLiveArchive(report, output);
    }

    assert.equal(evaluationFingerprint(cwd, execution.config), fingerprint, "Source changed during evaluation; evidence is stale.");
    assert(
        report.results.length === tests.length && report.results.every((result) => result.checks.every((check) => check.pass)),
        "Some Assistant scenarios failed. Inspect the local report before release."
    );
}

