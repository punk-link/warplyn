import { offlineSuiteReadiness } from "../offline/assistant-evaluation-offline-readiness.mjs";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { changedAiDependencies, classifyAssistantImpact } from "./assistant-evaluation-impact.mjs";
import { evaluationGit, evidenceReadiness } from "./assistant-evaluation-evidence.mjs";
import { productImpact } from "../../product-model/product-queries.mjs";
import { reviewAssistantImpact } from "./assistant-evaluation-impact-review.mjs";
import { isPresentationOnlySettingsChange } from "./assistant-evaluation-presentation-impact.mjs";
import { matchEvaluationEvidenceSource } from "../provenance/assistant-evaluation-source-provenance.mjs";


function collectImpact(record, cwd) {
    try {
        const fields = evaluationGit(cwd, "diff", "--name-status", "--no-renames", "-z", record.previousCommit, record.sourceCommit)
            .split(String.fromCharCode(0)).filter(Boolean);
        const paths = fields.filter((_, index) => index % 2 === 1);
        const modified = paths.filter((_, index) => fields[index * 2] === "M");
        const lock = (commit) => JSON.parse(evaluationGit(cwd, "show", `${commit}:package-lock.json`));
        const presentationOnly = modified.filter(
            (path) => isPresentationOnlySettingsChange(
                path,
                {
                    before: () => evaluationGit(cwd, "show", `${record.previousCommit}:${path}`),
                    after: () => evaluationGit(cwd, "show", `${record.sourceCommit}:${path}`),
                }
            )
        );

        const dependencies = changedAiDependencies(lock(record.previousCommit), lock(record.sourceCommit));

        return reviewAssistantImpact(classifyAssistantImpact(paths, dependencies, true, presentationOnly));
    } catch {
        return classifyAssistantImpact([], [], false);
    }
}


function collectProductImpact(impact, cwd) {
    try {
        const directory = join(cwd, "product-model/areas");
        const areas = readdirSync(directory).filter((file) => file.endsWith(".json"))
            .map((file) => JSON.parse(readFileSync(join(directory, file), "utf8")));
        return productImpact(areas, ["--full", ...impact.matches.map((match) => match.path)]);
    } catch {
        return { unavailable: "Product impact could not be collected. Review matched owners manually." };
    }
}


function matchedEvidenceReadiness(evidence, sourceMatch, scenarios) {
    if (sourceMatch.kind === "stale")
        return "missing or stale evidence";

    return evidenceReadiness(evidence, sourceMatch.identity, scenarios);
}


function readOfflineEvidence(cwd) {
    try {
        return JSON.parse(readFileSync(join(cwd, ".assistant-evaluations", "latest-offline.json"), "utf8"));
    } catch {
        return undefined;
    }
}


function suiteEvidenceSummary(impact, liveReadiness, offlineReport, offlineSourceMatch) {
    const offline = Object.fromEntries(
        Object.entries(offlineSuiteContracts).map(
            ([suite, contract]) => [
                suite,
                offlineSuiteReadiness(
                    offlineReport,
                    offlineSourceMatch,
                    contract.resultKey,
                    contract.planKey,
                    contract.statuses,
                    contract.versions
                ),
            ]
        )
    );
    const required = Object.fromEntries(
        impact.suites.map(
            (suite) => [
                suite,
                {
                    offline: offline[suite],
                    live: suite === "assistant" || suite === "integrated" ? impact.live ? liveReadiness : "not selected" : "not applicable",
                }
            ]
        )
    );
    const missing = Object.entries(required).flatMap(
        ([suite, status]) => [
            ...(status.offline === "ready" ? [] : [`${suite} offline: ${status.offline}`]),
            ...(status.live === "ready" || status.live === "not selected" || status.live === "not applicable"
                ? [] : [`${suite} live: ${status.live}`]),
        ]
    );

    return { required, missing };
}


export function reviewAssistantEvaluation(record, { cwd = process.cwd(), manual = false, print = console.log } = {}) {
    const context = readReleaseEvaluation(record, cwd);
    const overridePath = resolve(cwd, evaluationGit(cwd, "rev-parse", "--git-path", "assistant-evaluation-override.json"));
    const override = existsSync(overridePath) ? JSON.parse(readFileSync(overridePath, "utf8")) : undefined;
    const acceptedOverride = manual && override?.source === record.sourceCommit &&
        override?.previousCommit === record.previousCommit && typeof override?.reason === "string" && override.reason.trim().length >= 10;
    const report = createReleaseEvaluationReport(record, context, acceptedOverride ? override.reason : null, cwd);
    const path = resolve(cwd, evaluationGit(cwd, "rev-parse", "--git-path", "release-assistant-evaluation.json"));
    writeFileSync(path, `${JSON.stringify(report, null, 2)}\n`);
    const reviewed = report.impact.matches.filter((match) => match.category === "cross-cutting");
    printEvaluationReview(report, reviewed.length, path, print);
    if (!acceptedOverride)
        requireEvaluationEvidence(report, reviewed.length, path);

    return report;
}


function printEvaluationReview(report, reviewedCount, path, print) {
    const { impact, readiness, suiteEvidence } = report;
    print(`Assistant evaluation: ${readiness}. ${impact.matches.length} impact matches, ${impact.scenarios.length} selected scenarios.`);
    if (suiteEvidence.missing.length)
        print(`Evaluation evidence gaps: ${suiteEvidence.missing.join("; ")}.`);

    print(`Saved ${path}.`);
    if (reviewedCount)
        print(`Automatic impact review mapped ${reviewedCount} changes to all four suites and full live evaluation.`);

    if (reviewedCount && Object.values(suiteEvidence.required).some((status) => status.offline !== "ready"))
        print("npm run assistant:eval:offline");

    if (impact.live && readiness !== "ready")
        print(report.command);
}


function requireEvaluationEvidence({ impact, readiness, suiteEvidence }, reviewedCount, path) {
    if (impact.uncertain) {
        const uncertain = impact.matches.filter((match) => match.category === "uncertain");
        const reason = uncertain.some((match) => match.path === "comparison")
            ? "The release comparison is unavailable. Check both Git revisions."
            : `Unclassified changes (${uncertain.length}). Review impact.matches with category "uncertain" in ${path}. ` +
                "Rerunning evaluations cannot classify these paths.";
        throw new Error(`Assistant evidence needs review. ${reason}`);
    }

    if (reviewedCount && suiteEvidence.missing.length)
        throw new Error("Assistant evidence needs review. Resolve the listed evidence gaps for automatic impact review.");

    assert(
        !impact.live || readiness === "ready",
        "Assistant evidence needs review. Run the selected evaluations, or record a source-bound reason in the Git metadata " +
        "assistant-evaluation-override.json and use the explicit --manual release flow."
    );
}


export function readReleaseEvaluation(record, cwd) {
    const impact = collectImpact(record, cwd);
    const evidencePath = join(cwd, ".assistant-evaluations", "latest.json");
    let evidence;
    try {
        evidence = JSON.parse(readFileSync(evidencePath, "utf8"));
    } catch {
        evidence = undefined;
    }

    const sourceMatch = matchEvaluationEvidenceSource(evidence, record.sourceCommit, cwd);
    const readiness = impact.live ? matchedEvidenceReadiness(evidence, sourceMatch, impact.scenarios) : "no live scenarios selected";
    const offlineEvidence = readOfflineEvidence(cwd);
    const offlineSourceMatch = matchEvaluationEvidenceSource(offlineEvidence, record.sourceCommit, cwd);
    const suiteEvidence = suiteEvidenceSummary(impact, readiness, offlineEvidence, offlineSourceMatch);

    return { impact, evidence, sourceMatch, readiness, suiteEvidence };
}


function createReleaseEvaluationReport(record, { impact, evidence, sourceMatch, readiness, suiteEvidence }, overrideReason, cwd) {
    return {
        source: record.sourceCommit,
        previousCommit: record.previousCommit,
        impact,
        readiness,
        suiteEvidence,
        productImpact: collectProductImpact(impact, cwd),
        evidence: evidence ? {
            source: evidence.source,
            sourceMatch: sourceMatch.kind,
            createdAt: evidence.createdAt,
            config: evidence.config,
            usage: evidence.usage
        } : null,
        override: overrideReason,
        command: "npm run assistant:eval -- --live --config assistant-evaluation.example.json --budget 0.50",
        note: "Detection makes no provider calls. Core, browser, desktop, and manual quality checks remain separate."
    };
}


const offlineSuiteContracts = {
    assistant: {
        resultKey: "results",
        planKey: "assistantRouting",
        statuses: ["completed", "failed"],
        versions: ["datasetVersion", "fixtureVersion"],
    },
    editorial: {
        resultKey: "editorialResults",
        planKey: "editorialWriting",
        statuses: ["passed"],
        versions: ["editorialDatasetVersion", "editorialRubricVersion"],
    },
    reliability: {
        resultKey: "reliabilityResults",
        planKey: "simulatedReliability",
        statuses: ["passed"],
        versions: ["reliabilityFixtureVersion"],
    },
    integrated: {
        resultKey: "integratedResults",
        planKey: "integratedOutcomes",
        statuses: ["completed"],
        versions: ["datasetVersion", "fixtureVersion", "editorialDatasetVersion", "editorialRubricVersion"],
    },
};
