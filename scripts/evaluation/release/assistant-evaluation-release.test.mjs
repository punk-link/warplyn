import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import test from "node:test";
import { reviewAssistantEvaluation } from "./assistant-evaluation-release.mjs";

const privateArticleSentinelPattern = /private-article-sentinel/u;
const evidenceReviewRequiredPattern = /Assistant evidence needs review/u;
const missingOrFailedScenarioPattern = /missing or failed scenario/u;
const missingOrDuplicateOfflineRepeatsPattern = /missing or duplicate offline repeats/u;
const unexpectedOfflineOutcomePattern = /unexpected offline outcome/u;
const failedOrMissingOfflineChecksPattern = /failed or missing offline checks/u;
const offlineVersionMetadataPattern = /version metadata/u;
const unexpectedOfflineScenarioPattern = /unexpected offline scenario/u;
const incompleteOfflineSamplesPattern = /incomplete offline samples/u;
const incompatibleVersionMetadataPattern = /missing or incompatible version metadata/u;
import { classifyAssistantImpact } from "./assistant-evaluation-impact.mjs";
import { evaluationFingerprint, evaluationRubric } from "./assistant-evaluation-evidence.mjs";

test(
    "the evaluation rubric resolves the production scenario and grading files",
    () => {
        assert.equal(evaluationRubric(process.cwd(), {}).length, 64);
    }
);

test(
    "release impact uses both range endpoints, includes deleted owners, and binds manual gaps to the source",
    (t) => {
        const cwd = mkdtempSync(join(tmpdir(), "warplyn-evaluation-release-"));
        t.after(() => rmSync(cwd, { recursive: true, force: true }));
        const git = (...args) => execFileSync("git", args, { cwd, encoding: "utf8" }).trim();
        git("init", "--initial-branch=main");
        git("config", "user.name", "Evaluation test");
        git("config", "user.email", "evaluation@example.test");
        git("config", "commit.gpgsign", "false");
        writeFileSync(join(cwd, "package-lock.json"), '{"packages":{}}');
        const owner = "packages/server/src/application/assistant";
        mkdirSync(join(cwd, owner), { recursive: true });
        writeFileSync(join(cwd, owner, "prompt.ts"), "before");
        git("add", ".");
        git("commit", "-m", "baseline");
        const previousCommit = git("rev-parse", "HEAD");
        rmSync(join(cwd, owner, "prompt.ts"));
        git("add", ".");
        git("commit", "-m", "remove old prompt");
        const record = { previousCommit, sourceCommit: git("rev-parse", "HEAD") };
        const options = { cwd, print: () => undefined };
        const needsReviewPattern = /Assistant evidence needs review/u;
        assert.throws(() => reviewAssistantEvaluation(record, options), needsReviewPattern);
        const saved = JSON.parse(readFileSync(join(cwd, ".git/release-assistant-evaluation.json"), "utf8"));
        assert.equal(saved.impact.matches[0].path, `${owner}/prompt.ts`);
        assert.equal(saved.source, record.sourceCommit);
        writeFileSync(
            join(cwd, ".git/assistant-evaluation-override.json"),
            JSON.stringify(
                {
                    ...record,
                    source: record.sourceCommit,
                    reason: "Pilot pending; manually reviewed tool behavior."
                }
            )
        );
        assert.throws(() => reviewAssistantEvaluation(record, options), needsReviewPattern);
        assert.ok(reviewAssistantEvaluation(record, { ...options, manual: true }).override);
        const comparisonUnavailable = /release comparison is unavailable/u;
        assert.throws(() => reviewAssistantEvaluation({ ...record, sourceCommit: "unknown" }, { ...options, manual: true }), comparisonUnavailable);
        const shared = join(cwd, "packages/shared/src");
        mkdirSync(shared, { recursive: true });
        writeFileSync(join(shared, "unknown.ts"), "export {};");
        git("add", "packages/shared");
        git("commit", "-m", "unclassified change");
        const unclassified = /Unclassified changes \(1\).*Rerunning evaluations cannot classify/u;
        assert.throws(() => reviewAssistantEvaluation({ previousCommit, sourceCommit: git("rev-parse", "HEAD") }, options), unclassified);
    }
);


// Product scenarios: application.assistant-evaluation-release-evidence
test(
    "the release gate accepts a notes-only descendant and rejects dirty evaluated inputs even with an identical raw fingerprint",
    (t) => {
        const cwd = mkdtempSync(join(tmpdir(), "warplyn-evaluation-note-release-"));
        t.after(() => rmSync(cwd, { recursive: true, force: true }));
        const git = (...args) => execFileSync("git", args, { cwd, encoding: "utf8", stdio: "pipe" }).trim();
        const commit = (message) => {
            git("add", ".");
            git("commit", "-m", message);
            return git("rev-parse", "HEAD");
        };
        git("init", "--initial-branch=main");
        git("config", "user.name", "Evaluation test");
        git("config", "user.email", "evaluation@example.test");
        git("config", "commit.gpgsign", "false");
        writeFileSync(join(cwd, ".gitignore"), ".assistant-evaluations/\n");
        writeFileSync(join(cwd, "package-lock.json"), '{"packages":{}}');
        const owner = "packages/server/src/infrastructure/model-execution/recovery/model-call-recovery.ts";
        const beforeMetadata = commit("Before shared package configuration");
        mkdirSync(join(cwd, "packages/shared"), { recursive: true });
        writeFileSync(join(cwd, "packages/shared/package.json"), "{}");
        mkdirSync(dirname(join(cwd, owner)), { recursive: true });
        writeFileSync(join(cwd, owner), "before");
        const previousCommit = commit("Baseline");
        writeFileSync(join(cwd, owner), "after");
        const evaluatedSource = commit("Evaluated behavior");
        const scenarios = classifyAssistantImpact([owner]).scenarios;
        const config = { provider: "fixture", model: "fixture", liveWorkflow: true, repeats: 1, scenarios };
        const evidence = {
            evaluationReportVersion: 2,
            suiteMapVersion: "1.0.0",
            datasetVersion: "1.0.0",
            rubric: "fixture-rubric-v1",
            packageVersions: { ai: "test" },
            source: evaluatedSource,
            cleanSource: true,
            config,
            fingerprint: evaluationFingerprint(cwd, config),
            samplePlan: { liveSamples: { repeatCounts: Object.fromEntries(scenarios.map((id) => [id, 1])), expectedSamples: scenarios.length } },
            createdAt: "2026-12-13T00:00:00Z",
            usage: { unknownCalls: 0, reservedDollars: 0 },
            results: scenarios.map(
                (id) => ({
                    id,
                    sample: 1,
                    status: "completed",
                    failureOrigin: "none",
                    failureCategory: null,
                    checks: [{ name: "observed behavior", pass: true }],
                    attempts: { assistantModelSteps: 1, generationAttempts: 0, instrumentedModelStages: 1 },
                    stageDiagnostics: [],
                    privateSentinel: "private-article-sentinel"
                })
            )
        };
        mkdirSync(join(cwd, ".assistant-evaluations"));
        writeFileSync(join(cwd, ".assistant-evaluations/latest.json"), JSON.stringify(evidence));
        mkdirSync(join(cwd, "release-notes"));
        writeFileSync(join(cwd, "release-notes/1.0.1.json"), "draft");
        const sourceCommit = commit("Add notes after evaluation");
        const options = { cwd, print: () => undefined };
        const report = reviewAssistantEvaluation({ previousCommit, sourceCommit }, options);
        assert.equal(report.readiness, "ready");
        assert.equal(report.evidence.source, evaluatedSource);
        assert.equal(report.evidence.sourceMatch, "identical-inputs");
        assert.deepEqual(report.impact.suites, ["assistant", "editorial", "reliability", "integrated"]);
        assert.equal(report.suiteEvidence.required.assistant.live, "ready");
        assert.ok(report.suiteEvidence.missing.includes("assistant offline: missing or stale offline evidence"));
        assert.doesNotMatch(readFileSync(join(cwd, ".git/release-assistant-evaluation.json"), "utf8"), privateArticleSentinelPattern);

        const offlineEvidence = createOfflineEvidence(sourceCommit, cwd, scenarios);
        const reviewCrossCutting = () => reviewAssistantEvaluation({ previousCommit: beforeMetadata, sourceCommit }, options);
        assert.throws(reviewCrossCutting, evidenceReviewRequiredPattern);
        const offlinePath = join(cwd, ".assistant-evaluations/latest-offline.json");
        const reviewOffline = (updatedEvidence = offlineEvidence) => {
            writeFileSync(offlinePath, JSON.stringify(updatedEvidence));
            return reviewAssistantEvaluation({ previousCommit, sourceCommit }, options);
        };
        const healthyOfflineReport = reviewOffline();
        const automatic = reviewCrossCutting();
        assert.equal(automatic.override, null);
        assert.equal(automatic.impact.uncertain, false);
        assert.equal(automatic.impact.matches.find((match) => match.category === "cross-cutting").owner, "package configuration");
        assert.equal(healthyOfflineReport.readiness, "ready", "offline evidence must remain advisory");
        assert.equal(healthyOfflineReport.suiteEvidence.required.assistant.offline, "ready");
        assert.equal(healthyOfflineReport.suiteEvidence.required.editorial.offline, "ready");
        assert.equal(healthyOfflineReport.suiteEvidence.required.reliability.offline, "ready");
        assert.equal(healthyOfflineReport.suiteEvidence.required.integrated.offline, "ready");

        const duplicateRepeat = structuredClone(offlineEvidence);
        duplicateRepeat.results.find(({ id, sample }) => id === "discover-article" && sample === 2).sample = 1;
        const duplicateReport = reviewOffline(duplicateRepeat);
        assert.equal(duplicateReport.readiness, "ready", "invalid offline evidence must remain advisory");
        assert.match(duplicateReport.suiteEvidence.required.assistant.offline, missingOrDuplicateOfflineRepeatsPattern);

        const missingScenario = structuredClone(offlineEvidence);
        missingScenario.results = missingScenario.results.filter(({ id }) => id !== "step-exhaustion");
        const missingScenarioReport = reviewOffline(missingScenario);
        assert.equal(missingScenarioReport.readiness, "ready");
        assert.match(missingScenarioReport.suiteEvidence.required.assistant.offline, incompleteOfflineSamplesPattern);

        const unplannedScenario = structuredClone(offlineEvidence);
        unplannedScenario.results[0].id = "unplanned-scenario";
        const unplannedScenarioReport = reviewOffline(unplannedScenario);
        assert.equal(unplannedScenarioReport.readiness, "ready");
        assert.match(unplannedScenarioReport.suiteEvidence.required.assistant.offline, unexpectedOfflineScenarioPattern);

        const unexpectedFailure = structuredClone(offlineEvidence);
        unexpectedFailure.results.find(({ id }) => id === "discover-article").status = "failed";
        const unexpectedReport = reviewOffline(unexpectedFailure);
        assert.equal(unexpectedReport.readiness, "ready");
        assert.match(unexpectedReport.suiteEvidence.required.assistant.offline, unexpectedOfflineOutcomePattern);

        const missingChecks = structuredClone(offlineEvidence);
        missingChecks.results.find(({ id }) => id === "artifact-failure").checks = [];
        assert.match(reviewOffline(missingChecks).suiteEvidence.required.assistant.offline, failedOrMissingOfflineChecksPattern);

        const missingVersion = structuredClone(offlineEvidence);
        delete missingVersion.reliabilityFixtureVersion;
        const versionReport = reviewOffline(missingVersion);
        assert.equal(versionReport.readiness, "ready");
        assert.match(versionReport.suiteEvidence.required.reliability.offline, offlineVersionMetadataPattern);

        const missingRubric = structuredClone(offlineEvidence);
        delete missingRubric.rubric;
        const missingRubricReport = reviewOffline(missingRubric);
        assert.match(missingRubricReport.suiteEvidence.required.assistant.offline, offlineVersionMetadataPattern);

        const blankRubric = structuredClone(offlineEvidence);
        blankRubric.rubric = "  ";
        const blankRubricReport = reviewOffline(blankRubric);
        assert.match(blankRubricReport.suiteEvidence.required.assistant.offline, offlineVersionMetadataPattern);

        const staleSuiteMap = structuredClone(offlineEvidence);
        staleSuiteMap.suiteMapVersion = "0.9.0";
        const staleSuiteMapReport = reviewOffline(staleSuiteMap);
        assert.equal(staleSuiteMapReport.readiness, "ready", "invalid offline evidence must remain advisory");
        assert.match(staleSuiteMapReport.suiteEvidence.required.assistant.offline, offlineVersionMetadataPattern);

        const livePath = join(cwd, ".assistant-evaluations/latest.json");
        const invalidLiveVersionMetadata = [
            [
                "stale suite map",
                (report) => {
                    report.suiteMapVersion = "0.9.0";
                }
            ],
            [
                "missing suite map",
                (report) => {
                    delete report.suiteMapVersion;
                }
            ],
            [
                "missing dataset version",
                (report) => {
                    delete report.datasetVersion;
                }
            ],
            [
                "blank dataset version",
                (report) => {
                    report.datasetVersion = "  ";
                }
            ],
            [
                "missing rubric version",
                (report) => {
                    delete report.rubric;
                }
            ],
            [
                "blank rubric version",
                (report) => {
                    report.rubric = "  ";
                }
            ],
            [
                "empty package versions",
                (report) => {
                    report.packageVersions = {};
                }
            ],
            [
                "invalid package version",
                (report) => {
                    report.packageVersions = { ai: "  " };
                }
            ],
        ];
        for (const [reason, invalidate] of invalidLiveVersionMetadata) {
            const invalidEvidence = structuredClone(evidence);
            invalidate(invalidEvidence);
            writeFileSync(livePath, JSON.stringify(invalidEvidence));
            assert.throws(() => reviewAssistantEvaluation({ previousCommit, sourceCommit }, options), evidenceReviewRequiredPattern, reason);
            const invalidReport = JSON.parse(readFileSync(join(cwd, ".git/release-assistant-evaluation.json"), "utf8"));
            assert.match(invalidReport.suiteEvidence.required.assistant.live, incompatibleVersionMetadataPattern, reason);
        }

        writeFileSync(livePath, JSON.stringify(evidence));

        const malformedSamples = structuredClone(offlineEvidence);
        malformedSamples.results[0] = null;
        const malformedReport = reviewOffline(malformedSamples);
        assert.equal(malformedReport.readiness, "ready");
        assert.match(malformedReport.suiteEvidence.required.assistant.offline, unexpectedOfflineScenarioPattern);

        const failedRepeat = structuredClone(evidence);
        const repeatedId = scenarios[0];
        failedRepeat.config.repeatScenarios = [repeatedId];
        failedRepeat.samplePlan.liveSamples.repeatCounts[repeatedId] = 2;
        failedRepeat.samplePlan.liveSamples.expectedSamples++;
        failedRepeat.fingerprint = evaluationFingerprint(cwd, failedRepeat.config);
        failedRepeat.results.push(
            {
                ...failedRepeat.results.find(({ id }) => id === repeatedId),
                sample: 2,
                checks: [{ name: "recovered completion", pass: false }]
            }
        );
        writeFileSync(join(cwd, ".assistant-evaluations/latest.json"), JSON.stringify(failedRepeat));
        assert.throws(() => reviewAssistantEvaluation({ previousCommit, sourceCommit }, options), evidenceReviewRequiredPattern);
        const failedReport = JSON.parse(readFileSync(join(cwd, ".git/release-assistant-evaluation.json"), "utf8"));
        assert.match(failedReport.suiteEvidence.required.assistant.live, missingOrFailedScenarioPattern);

        git("update-index", "--chmod=+x", owner);
        assert.equal(evaluationFingerprint(cwd, failedRepeat.config), failedRepeat.fingerprint);
        assert.throws(() => reviewAssistantEvaluation({ previousCommit, sourceCommit: evaluatedSource }, options), evidenceReviewRequiredPattern);
    }
);


function createOfflineEvidence(source, cwd, liveScenarioIds) {
    const assistantScenarioIds = [...liveScenarioIds, "step-exhaustion"];
    const expectedFailureIds = new Set(
        ["artifact-failure", "permanent-read", "malformed-completion", "cancelled-generation", "stale-revision", "step-exhaustion"]
    );
    const assistantPlan = createOfflinePlan(
        assistantScenarioIds,
        (id) => expectedFailureIds.has(id) ? "failed" : "completed"
    );
    const config = {
        provider: "fixture",
        model: "MockLanguageModelV3",
        liveWorkflow: false,
        repeats: 2,
        scenarios: assistantScenarioIds
    };

    return {
        evaluationReportVersion: 2,
        suiteMapVersion: "1.0.0",
        source,
        cleanSource: true,
        fingerprint: evaluationFingerprint(cwd, config),
        rubric: "fixture-rubric",
        datasetVersion: "1.2.0",
        fixtureVersion: "1.0.0",
        editorialDatasetVersion: "1.0.0",
        editorialRubricVersion: "1.0.0",
        reliabilityFixtureVersion: "1.0.0",
        packageVersions: { ai: "1.0.0", promptfoo: "1.0.0" },
        createdAt: "2026-12-23T00:00:00Z",
        config,
        usage: { calls: 0, inputTokens: null, outputTokens: null, unknownCalls: 0, reservedDollars: 0, estimatedDollars: 0 },
        ...offlineFixtureSuites(assistantPlan),
    };
}


function createOfflinePlan(scenarioIds, getExpectedStatus) {
    return {
        scenarioIds,
        repeatCount: 2,
        expectedSamples: scenarioIds.length * 2,
        expectedStatuses: Object.fromEntries(scenarioIds.map((id) => [id, getExpectedStatus(id)])),
    };
}


function createAssistantSamples(plan) {
    return plan.scenarioIds.flatMap(
        (id) => [1, 2].map(
            (sample) => ({
                id,
                sample,
                status: plan.expectedStatuses[id],
                failureOrigin: "none",
                failureCategory: null,
                checks: [{ dimension: "completion", name: "fixture outcome matches scenario", pass: true }],
                attempts: { assistantModelSteps: 1, generationAttempts: 0, instrumentedModelStages: 1 },
                stageDiagnostics: [],
                usage: { providerCalls: 0, inputTokens: null, outputTokens: null, costDollars: 0 },
            })
        )
    );
}


function createOfflineSamples(scenarioIds, status, attempts) {
    return scenarioIds.flatMap(
        (id) => [1, 2].map(
            (sample) => ({
                id,
                sample,
                status,
                failureOrigin: "none",
                failureCategory: null,
                checks: [{ name: "expected offline outcome", pass: true }],
                attempts,
                stageDiagnostics: [],
                usage: { providerCalls: 0, inputTokens: null, outputTokens: null, costDollars: 0 },
            })
        )
    );
}


function createReliabilitySamples(scenarioIds) {
    const scenarioDetails = new Map(
        [
            [
                "replay-safe-transient",
                {
                    attempts: { providerAttempts: 2, recoveryRetries: 1 },
                    providerAttempts: [12, 12],
                    retryBackoff: [125],
                    total: 149
                }
            ],
            [
                "non-replay-safe-transient",
                {
                    attempts: { providerAttempts: 1, recoveryRetries: 0 },
                    providerAttempts: [12],
                    retryBackoff: [],
                    total: 12
                }
            ],
            [
                "retry-budget-exhausted",
                {
                    attempts: { providerAttempts: 2, recoveryRetries: 1 },
                    providerAttempts: [12, 12],
                    retryBackoff: [125],
                    total: 149
                }
            ],
        ]
    );

    return scenarioIds.flatMap(
        (id) => [1, 2].map(
            (sample) => {
                const details = scenarioDetails.get(id);
                return {
                    id,
                    sample,
                    status: "passed",
                    failureOrigin: "simulated",
                    failureCategory: "network",
                    checks: [{ dimension: "recovery", name: "recovery policy matches scenario", pass: true }],
                    attempts: details.attempts,
                    stageLatencyMs: { kind: "simulated", providerAttempts: details.providerAttempts, retryBackoff: details.retryBackoff, total: details.total },
                    usage: { providerCalls: 0, inputTokens: null, outputTokens: null, costDollars: 0 },
                };
            }
        )
    );
}


function offlineFixtureSuites(assistantPlan) {
    const editorialIds = ["selection-fidelity", "markdown-structure"];
    const reliabilityIds = ["replay-safe-transient", "non-replay-safe-transient", "retry-budget-exhausted"];
    const integratedIds = ["selection-proposal"];

    return {
        samplePlan: {
            assistantRouting: assistantPlan,
            editorialWriting: createOfflinePlan(editorialIds, () => "passed"),
            simulatedReliability: createOfflinePlan(reliabilityIds, () => "passed"),
            integratedOutcomes: createOfflinePlan(integratedIds, () => "completed"),
        },
        results: createAssistantSamples(assistantPlan),
        editorialResults: createOfflineSamples(editorialIds, "passed", { assistantModelCalls: 0, editorialModelCalls: 1 }),
        reliabilityResults: createReliabilitySamples(reliabilityIds),
        integratedResults: createOfflineSamples(
            integratedIds,
            "completed",
            { assistantModelSteps: 1, generationAttempts: 0, instrumentedModelStages: 1 }
        ),
    };
}
