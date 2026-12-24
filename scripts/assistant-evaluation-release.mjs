import assert from "node:assert/strict";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { changedAiDependencies, classifyAssistantImpact } from "./assistant-evaluation-impact.mjs";
import {
    evaluationGit, evidenceReadiness, hasValidEvaluationVersionMetadata, isValidEvaluationAttempts, isValidEvaluationFailureMetadata,
    isValidEvaluationStageDiagnostics,
} from "./assistant-evaluation-evidence.mjs";
import { execFileSync } from "node:child_process";
import { isPresentationOnlySettingsChange } from "./assistant-evaluation-presentation-impact.mjs";
import { matchEvaluationEvidenceSource } from "./assistant-evaluation-source-provenance.mjs";


function collectImpact(record, cwd) {
    try {
        const paths = evaluationGit(cwd, "diff", "--name-only", "--no-renames", "-z", record.previousCommit, record.sourceCommit)
            .split(String.fromCharCode(0)).filter(Boolean);
        const lock = (commit) => JSON.parse(evaluationGit(cwd, "show", `${commit}:package-lock.json`));
        const presentationOnly = paths.filter(
            (path) => isPresentationOnlySettingsChange(
                path,
                {
                    before: () => evaluationGit(cwd, "show", `${record.previousCommit}:${path}`),
                    after: () => evaluationGit(cwd, "show", `${record.sourceCommit}:${path}`),
                }
            )
        );

        return classifyAssistantImpact(paths, changedAiDependencies(lock(record.previousCommit), lock(record.sourceCommit)), true, presentationOnly);
    } catch {
        return classifyAssistantImpact([], [], false);
    }
}


function collectProductImpact(impact, cwd) {
    if (!existsSync(join(cwd, "scripts/product-model.mjs")))
        return { unavailable: "Product impact command is unavailable in this checkout." };

    try {
        return JSON.parse(
            execFileSync(
                process.execPath,
                ["scripts/product-model.mjs", "impact", "--full",
                    ...impact.matches.map((match) => match.path)],
                { cwd, encoding: "utf8", maxBuffer: 4_000_000 }
            )
        );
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


function offlineSuiteReadiness(report, sourceMatch, resultKey, planKey, acceptedStatuses, requiredVersions) {
    try {
        if (!report || !["exact", "identical-inputs"].includes(sourceMatch?.kind))
            return "missing or stale offline evidence";

        if (!hasOfflineVersionMetadata(report, requiredVersions))
            return "missing or incompatible offline version metadata";

        if (!hasOfflineUsage(report.usage))
            return "unresolved offline usage";

        const plan = report.samplePlan?.[planKey];
        if (!hasValidOfflinePlan(plan, acceptedStatuses))
            return "missing or invalid offline repeat plan";

        if (resultKey === "results" && !sameStringList(report.config.scenarios, plan.scenarioIds))
            return "offline scenario plan mismatch";

        const samples = report[resultKey];
        if (!Array.isArray(samples) || samples.length !== plan.expectedSamples)
            return "missing or incomplete offline samples";

        if (samples.some((sample) => !sample || !plan.scenarioIds.includes(sample.id)))
            return "unexpected offline scenario";

        for (const scenarioId of plan.scenarioIds) {
            const repeats = samples.filter((sample) => sample.id === scenarioId);
            if (repeats.length !== plan.repeatCount || !hasExpectedOfflineRepeatNumbers(repeats, plan.repeatCount))
                return `missing or duplicate offline repeats: ${scenarioId}`;

            for (const sample of repeats) {
                if (sample.status !== plan.expectedStatuses[scenarioId])
                    return `unexpected offline outcome: ${scenarioId}`;

                if (!hasPassingOfflineChecks(sample.checks))
                    return `failed or missing offline checks: ${scenarioId}`;

                if (!hasOfflineSampleEvidence(sample, resultKey))
                    return `incomplete offline sample metadata: ${scenarioId}`;
            }
        }

        return "ready";
    } catch {
        return "invalid offline evidence";
    }
}


function hasOfflineVersionMetadata(report, requiredVersions) {
    return hasValidEvaluationVersionMetadata(report, requiredVersions) &&
        report.config?.liveWorkflow === false && typeof report.createdAt === "string" &&
        typeof report.rubric === "string" && report.rubric.trim().length > 0;
}


function hasOfflineUsage(usage) {
    return Boolean(
        usage && usage.calls === 0 && usage.unknownCalls === 0 && usage.reservedDollars === 0 &&
        usage.inputTokens === null && usage.outputTokens === null
    );
}


function hasValidOfflinePlan(plan, acceptedStatuses) {
    if (!plan || !Array.isArray(plan.scenarioIds) || plan.scenarioIds.length === 0 ||
        plan.scenarioIds.some((id) => typeof id !== "string" || !id.trim()) ||
        new Set(plan.scenarioIds).size !== plan.scenarioIds.length || !Number.isSafeInteger(plan.repeatCount) || plan.repeatCount < 1 ||
        plan.expectedSamples !== plan.scenarioIds.length * plan.repeatCount ||
        !plan.expectedStatuses || typeof plan.expectedStatuses !== "object" || Array.isArray(plan.expectedStatuses))
        return false;

    const statusIds = Object.keys(plan.expectedStatuses).sort();
    const scenarioIds = [...plan.scenarioIds].sort();

    return sameStringList(statusIds, scenarioIds) &&
        scenarioIds.every((id) => acceptedStatuses.includes(plan.expectedStatuses[id]));
}


function sameStringList(left, right) {
    return Array.isArray(left) && Array.isArray(right) && left.length === right.length &&
        left.every((value, index) => value === right[index]);
}


function hasExpectedOfflineRepeatNumbers(samples, repeatCount) {
    const numbers = samples.map((sample) => sample.sample).sort((left, right) => left - right);
    return numbers.every((number, index) => Number.isSafeInteger(number) && number === index + 1) && numbers.length === repeatCount;
}


function hasPassingOfflineChecks(checks) {
    return Array.isArray(checks) && checks.length > 0 && checks.every((check) => check?.pass === true);
}


function hasOfflineSampleEvidence(sample, resultKey) {
    if (!isValidEvaluationAttempts(sample.attempts) || !isValidEvaluationFailureMetadata(sample) ||
        !["none", "simulated"].includes(sample.failureOrigin) || !hasOfflineSampleUsage(sample.usage))
        return false;

    if (resultKey === "reliabilityResults")
        return hasSimulatedStageLatency(sample.stageLatencyMs, sample.attempts);

    return isValidEvaluationStageDiagnostics(sample.stageDiagnostics);
}


function hasOfflineSampleUsage(usage) {
    return Boolean(usage && usage.providerCalls === 0 && usage.inputTokens === null && usage.outputTokens === null);
}


function hasSimulatedStageLatency(latency, attempts) {
    if (!latency || latency.kind !== "simulated" || !Number.isFinite(latency.total) || latency.total < 0 ||
        !Array.isArray(latency.providerAttempts) || !Array.isArray(latency.retryBackoff) ||
        latency.providerAttempts.length !== attempts.providerAttempts || latency.retryBackoff.length !== attempts.recoveryRetries)
        return false;

    return [...latency.providerAttempts, ...latency.retryBackoff].every((duration) => Number.isFinite(duration) && duration >= 0);
}


function suiteEvidenceSummary(impact, liveReadiness, offlineReport, offlineSourceMatch) {
    const offline = {
        assistant: offlineSuiteReadiness(
            offlineReport,
            offlineSourceMatch,
            "results",
            "assistantRouting",
            ["completed", "failed"],
            ["datasetVersion", "fixtureVersion"]
        ),
        editorial: offlineSuiteReadiness(
            offlineReport,
            offlineSourceMatch,
            "editorialResults",
            "editorialWriting",
            ["passed"],
            ["editorialDatasetVersion", "editorialRubricVersion"]
        ),
        reliability: offlineSuiteReadiness(
            offlineReport,
            offlineSourceMatch,
            "reliabilityResults",
            "simulatedReliability",
            ["passed"],
            ["reliabilityFixtureVersion"]
        ),
        integrated: offlineSuiteReadiness(
            offlineReport,
            offlineSourceMatch,
            "integratedResults",
            "integratedOutcomes",
            ["completed"],
            ["datasetVersion", "fixtureVersion", "editorialDatasetVersion", "editorialRubricVersion"]
        ),
    };
    const required = Object.fromEntries(
        impact.suites.map(
            (suite) => [suite, {
                offline: offline[suite],
                live: suite === "assistant" || suite === "integrated" ? impact.live ? liveReadiness : "not selected" : "not applicable",
            }]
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
    const overridePath = resolve(cwd, evaluationGit(cwd, "rev-parse", "--git-path", "assistant-evaluation-override.json"));
    const override = existsSync(overridePath) ? JSON.parse(readFileSync(overridePath, "utf8")) : undefined;
    const acceptedOverride = manual && override?.source === record.sourceCommit &&
        override?.previousCommit === record.previousCommit && typeof override?.reason === "string" && override.reason.trim().length >= 10;
    const report = {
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
        override: acceptedOverride ? override.reason : null,
        command: "npm run assistant:eval -- --live --config <local-config.json> --budget <USD>",
        note: "Detection makes no provider calls. Core, browser, desktop, and manual quality checks remain separate."
    };
    const path = resolve(cwd, evaluationGit(cwd, "rev-parse", "--git-path", "release-assistant-evaluation.json"));
    writeFileSync(path, `${JSON.stringify(report, null, 2)}\n`);
    print(`Assistant evaluation: ${readiness}. Impact: ${impact.matches.map((match) => `${match.category}: ${match.path}`).join(", ") || "none"}.`);
    if (suiteEvidence.missing.length)
        print(`Evaluation evidence gaps: ${suiteEvidence.missing.join("; ")}.`);

    print(`Saved ${path}. ${report.command}`);
    assert(
        acceptedOverride || !impact.uncertain && (!impact.live || readiness === "ready"),
        "Assistant evidence needs review. Run the selected evaluations, or record a source-bound reason in the Git metadata " +
        "assistant-evaluation-override.json and use the explicit --manual release flow."
    );

    return report;
}
