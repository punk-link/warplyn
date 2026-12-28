import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { changedAiDependencies, classifyAssistantImpact, evaluationSuiteMapVersion } from "./assistant-evaluation-impact.mjs";
import { evidenceReadiness, evaluationPackageVersions } from "./assistant-evaluation-evidence.mjs";
import { summarizeEvaluationOutcomes } from "../reporting/assistant-evaluation-outcomes.mjs";
import { createLiveSamplePlan } from "../live/assistant-evaluation.mjs";
import { reviewAssistantImpact } from "./assistant-evaluation-impact-review.mjs";


test(
    "known shared owners require full coverage while unknown paths and missing comparisons still block",
    () => {
        const settings = "packages/shared/src/settings/settings.ts";
        const review = reviewAssistantImpact(classifyAssistantImpact([settings]));
        assert.equal(review.live, true);
        assert.deepEqual(review.suites, ["assistant", "editorial", "reliability", "integrated"]);
        assert.equal(review.uncertain, false);
        assert.equal(review.matches[0].owner, "settings");
        assert.equal(reviewAssistantImpact(classifyAssistantImpact([settings, "packages/server/src/new-area/x.ts"])).uncertain, true);
        assert.equal(reviewAssistantImpact(classifyAssistantImpact([settings], [], false)).uncertain, true);
        assert.equal(reviewAssistantImpact(classifyAssistantImpact([settings], [], true, [settings])).live, false);
    }
);


test(
    "live sample plans record repeated counts before provider execution",
    () => {
        const plan = createLiveSamplePlan(
            [{ id: "discover-article" }, { id: "selection-proposal" }],
            { repeats: 1, repeatScenarios: ["selection-proposal"] }
        );

        assert.deepEqual(plan, { liveSamples: { repeatCounts: { "discover-article": 1, "selection-proposal": 2 }, expectedSamples: 3 } });
    }
);

test(
    "release selection and the runnable example cover the same curated scenarios",
    () => {
        const config = JSON.parse(readFileSync(new URL("../../../assistant-evaluation.example.json", import.meta.url), "utf8"));
        const impact = classifyAssistantImpact(["packages/server/src/application/assistant/example.ts"]);
        assert.equal(config.scenarios.length, 23);
        assert.deepEqual(new Set(impact.scenarios), new Set(config.scenarios));
        assert.ok(config.repeatScenarios.every((id) => config.scenarios.includes(id)));
        assert.equal(impact.scenarios.includes("step-exhaustion"), false, "Fixture-only exhaustion remains outside paid live runs.");
    }
);

test(
    "Assistant impact distinguishes decisions, execution, UI, uncertainty and unrelated changes",
    () => {
        assert.equal(classifyAssistantImpact(["site/index.html", "docs/example.md"]).relevant, false);
        assert.equal(classifyAssistantImpact(["packages/server/src/application/assistant/requests/example.ts"]).live, true);
        assert.equal(classifyAssistantImpact(["packages/server/src/application/skills/catalog/assistant-skill-catalog.ts"]).live, true);
        assert.equal(classifyAssistantImpact(["packages/server/src/application/editorial/example.ts"]).live, true);
        const ui = classifyAssistantImpact(["packages/web/src/workspace/components/AssistantPanel.tsx"]);
        assert.equal(ui.live, false);
        assert.equal(ui.checks.browser, true);
        assert.equal(classifyAssistantImpact(["packages/shared/src/contracts/example.ts"]).uncertain, true);
        assert.equal(classifyAssistantImpact([], [], false).uncertain, true);
    }
);


test(
    "instruction, tool, runtime and workflow edits select the suites that cover each boundary",
    () => {
        const instruction = classifyAssistantImpact(["packages/server/src/infrastructure/instructions/assistant/selection.md"]).matches[0];
        const tool = classifyAssistantImpact(["packages/server/src/application/assistant/capabilities/read-article.ts"]).matches[0];
        const runtime = classifyAssistantImpact(["packages/server/src/infrastructure/model-execution/recovery/model-call-recovery.ts"]).matches[0];
        const assistantRuntime = classifyAssistantImpact(["packages/server/src/infrastructure/assistant/ai-sdk-assistant-agent.ts"]).matches[0];
        const editorial = classifyAssistantImpact(["packages/server/src/application/editorial/streaming/prepare-editorial-stream.ts"]).matches[0];
        const recovery = classifyAssistantImpact(["packages/server/src/application/skills/recovery/services/assistant-skill-recovery-service.ts"]).matches[0];

        assert.equal(instruction.changeType, "instruction");
        for (const path of [
            "packages/server/src/application/skills/assistant-skill-catalog.ts",
            "packages/server/src/application/skills/catalog/assistant-skill-catalog.ts",
            "packages/server/src/application/skills/skill-package-parser.ts",
            "packages/server/src/application/skills/packages/skill-package-parser.ts",
        ]) {
            const change = classifyAssistantImpact([path]).matches[0];
            assert.equal(change.changeType, "instruction");
            assert.deepEqual(change.suites, ["assistant", "editorial", "integrated"]);
        }

        assert.deepEqual(instruction.suites, ["assistant", "editorial", "integrated"]);
        assert.equal(tool.changeType, "tool");
        assert.deepEqual(tool.suites, ["assistant", "integrated"]);
        assert.equal(runtime.changeType, "runtime");
        assert.deepEqual(runtime.suites, ["assistant", "editorial", "reliability", "integrated"]);
        assert.equal(assistantRuntime.changeType, "runtime");
        assert.equal(recovery.changeType, "workflow");
        assert.deepEqual(recovery.suites, ["assistant", "integrated"]);
        assert.equal(editorial.changeType, "workflow");
        assert.deepEqual(editorial.suites, ["editorial", "integrated"]);
    }
);

test(
    "lockfile classification ignores unrelated dependencies and catches nested provider changes",
    () => {
        const before = {
            packages: {
                "node_modules/ai": { version: "1" },
                "node_modules/example": { version: "1" },
                "node_modules/tool/node_modules/@ai-sdk/openai": { version: "1" }
            }
        };
        const after = structuredClone(before);
        after.packages["node_modules/example"].version = "2";
        assert.deepEqual(changedAiDependencies(before, after), []);
        after.packages["node_modules/tool/node_modules/@ai-sdk/openai"].version = "2";
        assert.equal(changedAiDependencies(before, after).length, 1);
        assert.equal(classifyAssistantImpact([], changedAiDependencies(before, after)).live, true);
    }
);


test(
    "development tooling, docs and offline tests do not select live model evaluations",
    () => {
        const impact = classifyAssistantImpact(
            [
                "docs/development/guides/ai/assistant-evaluation.md",
                "scripts/evaluation/release/assistant-evaluation-impact.mjs",
                "scripts/evaluation/release/assistant-evaluation-release.mjs",
                "scripts/evaluation/reporting/assistant-evaluation-dashboard.mjs",
                "scripts/evaluation/reporting/assistant-evaluation-dashboard.css",
                "e2e/browser/assistant/assistant-evaluation-dashboard.spec.mjs",
                "packages/ai-evaluation/tests/integration/evaluation-workflows.test.ts",
            ]
        );
        assert.equal(impact.live, false);
        assert.equal(impact.uncertain, false);
        assert.deepEqual(impact.matches, []);
        assert.equal(classifyAssistantImpact(["packages/ai-evaluation/src/assistant/scenarios/evaluation-scenarios.ts"]).live, true);
        const nestedTest = "packages/ai-evaluation/tests/execution/evaluation-budget.test.ts";
        assert.equal(classifyAssistantImpact([nestedTest]).live, false);
        assert.equal(classifyAssistantImpact(["scripts/evaluation/live/assistant-evaluation-grading.mjs"]).live, true);
        assert.equal(classifyAssistantImpact(["assistant-evaluation.example.json"]).live, true);
        for (const path of [
            "packages/ai-evaluation/package.json",
            "packages/ai-evaluation/tsconfig.json",
            "packages/server/test-support/evaluation-api/application.ts",
            "packages/server/test-support/create-test-persistence.ts",
        ])
            assert.equal(classifyAssistantImpact([path]).live, true);
    }
);


test(
    "AI dependencies used exclusively by development tools are excluded without hiding runtime transitions",
    () => {
        const path = "node_modules/promptfoo/node_modules/ai";
        const before = { packages: {} };
        const after = { packages: { [path]: { version: "1", dev: true } } };
        assert.deepEqual(changedAiDependencies(before, after), []);
        assert.deepEqual(changedAiDependencies(after, before), []);
        after.packages[path].dev = false;
        assert.deepEqual(changedAiDependencies(before, after), [path]);
        const unknown = { packages: { [path]: { version: "2" } } };
        assert.deepEqual(changedAiDependencies(after, unknown), [path]);
        assert.deepEqual(changedAiDependencies(unknown, before), [path]);
    }
);

test(
    "release evidence retains failures across repeats and rejects stale, incomplete and simulated evidence",
    () => {
        const identity = { source: "source", fingerprint: "fingerprint" };
        const config = { liveWorkflow: true, repeats: 1 };
        const sample = {
            id: "case",
            sample: 1,
            status: "completed",
            failureOrigin: "none",
            failureCategory: null,
            checks: [{ pass: true }],
            attempts: { assistantModelSteps: 1, generationAttempts: 0, instrumentedModelStages: 1 },
            stageDiagnostics: []
        };
        const report = {
            ...identity,
            evaluationReportVersion: 2,
            suiteMapVersion: evaluationSuiteMapVersion,
            datasetVersion: "1.0.0",
            rubric: "fixture-rubric-v1",
            packageVersions: evaluationPackageVersions(process.cwd()),
            config,
            samplePlan: { liveSamples: { repeatCounts: { case: 1 }, expectedSamples: 1 } },
            usage: { unknownCalls: 0, reservedDollars: 0 },
            results: [sample]
        };
        assert.equal(evidenceReadiness(report, identity, ["case"]), "ready");

        const invalidVersionMetadata = [
            ["stale suite map version", { suiteMapVersion: "0.9.0" }],
            ["missing report schema", { evaluationReportVersion: undefined }],
            ["unsupported report schema", { evaluationReportVersion: 1 }],
            ["missing suite map version", { suiteMapVersion: undefined }],
            ["missing dataset version", { datasetVersion: undefined }],
            ["blank dataset version", { datasetVersion: "  " }],
            ["missing rubric version", { rubric: undefined }],
            ["blank rubric version", { rubric: "  " }],
            ["missing package versions", { packageVersions: undefined }],
            ["empty package versions", { packageVersions: {} }],
            ["invalid package versions shape", { packageVersions: [] }],
            ["blank package version", { packageVersions: { ai: "  " } }],
            ["non-string package version", { packageVersions: { ai: 1 } }],
        ];
        for (const [reason, metadata] of invalidVersionMetadata)
            assert.equal(evidenceReadiness({ ...report, ...metadata }, identity, ["case"]), "missing or incompatible version metadata", reason);

        assert.ok(Object.keys(report.packageVersions).length > 0, "the live producer's lockfile package map is nonempty");
        assert.ok(Object.values(report.packageVersions).every((version) => typeof version === "string" && version.trim().length > 0));

        for (const attempts of [
            { assistantModelCalls: 0, editorialModelCalls: 1 },
            { providerAttempts: 2, recoveryRetries: 1 },
        ]) {
            report.results = [{ ...sample, attempts }];
            assert.equal(evidenceReadiness(report, identity, ["case"]), "ready");
        }

        report.results = [sample];
        report.config.repeatScenarios = ["case"];
        report.samplePlan.liveSamples.repeatCounts.case = 2;
        report.samplePlan.liveSamples.expectedSamples = 2;
        assert.notEqual(evidenceReadiness(report, identity, ["case"]), "ready");
        report.config.repeatScenarios = [];
        report.samplePlan.liveSamples.repeatCounts.case = 1;
        report.samplePlan.liveSamples.expectedSamples = 1;
        assert.notEqual(evidenceReadiness(report, { ...identity, source: "changed" }, ["case"]), "ready");
        assert.notEqual(evidenceReadiness(report, identity, ["missing"]), "ready");
        report.results.unshift({ ...sample, sample: 1, checks: [{ pass: false }] });
        report.results[1].sample = 2;
        report.config.repeatScenarios = ["case"];
        report.samplePlan.liveSamples.repeatCounts.case = 2;
        report.samplePlan.liveSamples.expectedSamples = 2;
        assert.notEqual(evidenceReadiness(report, identity, ["case"]), "ready");
    }
);


test(
    "suite outcomes distinguish provider failures, recovery defects, and quality defects",
    () => {
        const outcomes = summarizeEvaluationOutcomes(
            {
                routingSamples: [
                    { id: "route", checks: [{ dimension: "routing", name: "route", pass: false }] },
                    {
                        id: "provider",
                        failureOrigin: "provider",
                        failureCategory: "network",
                        checks: [{ dimension: "response", name: "provider", pass: true }],
                    },
                ],
                integratedSamples: [{ id: "artifact", checks: [{ dimension: "completion", name: "artifact persistence", pass: false }] }],
                reliabilitySamples: [
                    {
                        id: "network",
                        failureOrigin: "simulated",
                        failureCategory: "network",
                        checks: [{ dimension: "recovery", name: "expected retry", pass: true }],
                    },
                    {
                        id: "recovery-defect",
                        failureOrigin: "simulated",
                        failureCategory: "network",
                        checks: [{ dimension: "recovery", name: "retry exhausted", pass: false }],
                    },
                ],
            }
        );

        assert.equal(outcomes.routing.qualityFailureSamples, 1);
        assert.equal(outcomes.routing.providerFailureSamples, 1);
        assert.equal(outcomes.integrated.recoveryFailureSamples, 1);
        assert.equal(outcomes.reliability.providerFailureSamples, 0);
        assert.equal(outcomes.reliability.simulatedFailureSamples, 2);
        assert.equal(outcomes.reliability.recoveryFailureSamples, 1);
        assert.equal(outcomes.reliability.qualityFailureSamples, 0);
        assert.equal(outcomes.reliability.failedSamples, 1);
    }
);
