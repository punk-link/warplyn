import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { evaluationPackageVersions, evaluationRubric, evaluationSourceClean } from "../release/assistant-evaluation-evidence.mjs";
import { summarizeEvaluationOutcomes } from "../reporting/assistant-evaluation-outcomes.mjs";
import { evaluationSuiteMapVersion } from "../release/assistant-evaluation-impact.mjs";
import { offlineRepeats } from "./assistant-evaluation-offline-fixtures.mjs";


export function createOfflineReport(cwd, config, datasets, identity) {
    const {
        datasetVersion: editorialEvaluationDatasetVersion,
        rubricVersion: editorialEvaluationRubricVersion,
        humanRubrics: editorialHumanRubrics,
    } = datasets.editorial;
    const { fixtureVersion: reliabilityEvaluationFixtureVersion } = datasets.reliability;
    return {
        ...offlineReportMetadata(cwd, config, datasets.assistant, identity),
        samplePlan: offlineSamplePlans(datasets),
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
        promptfooId: null
    };
}


function offlineReportMetadata(cwd, config, assistant, { source, fingerprint }) {
    const { datasetVersion: evaluationDatasetVersion, fixtureVersion: offlineEvaluationFixtureVersion } = assistant;
    return {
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
        config
    };
}


function offlineSamplePlans(datasets) {
    const { scenarios: evaluationScenarios } = datasets.assistant;
    const { scenarios: editorialEvaluationScenarios } = datasets.editorial;
    const { scenarios: reliabilityEvaluationScenarios } = datasets.reliability;
    const { integratedScenario } = datasets;

    return {
        assistantRouting: createOfflineSamplePlan(
            evaluationScenarios,
            ({ outcome }) => outcome === "failed" ? "failed" : "completed"
        ),
        editorialWriting: createOfflineSamplePlan(editorialEvaluationScenarios, () => "passed"),
        simulatedReliability: createOfflineSamplePlan(reliabilityEvaluationScenarios, () => "passed"),
        integratedOutcomes: createOfflineSamplePlan([integratedScenario], () => "completed"),
    };
}


export function createOfflineReportWriter(report, reportPath) {
    return () => {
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
}


export function writeOfflineArchive(report, output) {
    const archive = resolve(output, `offline-${report.createdAt.replaceAll(":", "-")}.json`);
    writeFileSync(archive, `${JSON.stringify(report, null, 2)}\n`);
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

