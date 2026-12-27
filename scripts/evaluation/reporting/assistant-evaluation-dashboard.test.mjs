import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { renderEvaluationDashboard } from "./assistant-evaluation-dashboard.mjs";
import { gradeEvaluationOutput } from "../live/assistant-evaluation-grading.mjs";

test(
    "local dashboard preserves repeated failures, unknown cost, skips and stale evidence without scripts",
    () => {
        const sample = {
            id: "case",
            category: "recovery",
            mode: "fixture-capabilities",
            status: "completed",
            checks: [{ name: "retry", pass: false }],
            calls: [],
            text: "<script>private</script>",
            latencyMs: 12,
            artifacts: [{ kind: "proposal", content: "<script>synthetic proposal</script>" }]
        };
        const report = {
            source: "candidate",
            createdAt: "today",
            config: { provider: "fixture", model: "offline" },
            usage: { estimatedDollars: 0.01, reservedDollars: 0, unknownCalls: 1 },
            results: [sample, { ...sample, checks: [{ name: "retry", pass: true }] }, { ...sample, status: "skipped", checks: [] }]
        };
        const html = renderEvaluationDashboard(report, { stale: true, baseline: report });
        for (const expected of ["STALE", "Unknown-usage calls: 1", "case / sample 1: fail", "case / sample 2: pass", "case / sample 3: skipped"])
            assert.ok(html.includes(expected), expected);

        assert.ok(html.includes("&lt;script&gt;private&lt;/script&gt;"));
        assert.ok(html.includes("&lt;script&gt;synthetic proposal&lt;/script&gt;"));
        assert.ok(!html.includes("<script>"));
        assert.ok(html.includes("Show failures and skipped cases only"));
        assert.ok(html.includes("covers 1 selected scenario"));
        assert.ok(html.includes("with 3 evaluation samples"));
        assert.ok(html.includes("Offline automated test counts are separate."));
        const targeted = renderEvaluationDashboard(report, { targeted: true });
        assert.ok(targeted.includes("Targeted retest"));
        assert.ok(targeted.includes('href="promptfoo-targeted.html"'));
        const full = renderEvaluationDashboard(report, { hasRetest: true });
        assert.ok(full.includes('href="dashboard-targeted.html"'));
        assert.ok(full.includes("Its results do not replace this full run."));
    }
);

test(
    "Promptfoo custom provider, function assertion, no-cache and static HTML export work offline",
    async (t) => {
        const directory = mkdtempSync(join(tmpdir(), "warplyn-promptfoo-evaluation-"));
        t.after(() => rmSync(directory, { recursive: true, force: true }));
        process.env.PROMPTFOO_DISABLE_TELEMETRY = "true";
        process.env.PROMPTFOO_DISABLE_UPDATE = "true";
        process.env.PROMPTFOO_CONFIG_DIR = directory;
        const { evaluate } = await import("promptfoo");
        let calls = 0;
        const outputPath = join(directory, "results.html");
        const evaluation = await evaluate(
            {
                description: "Offline integration",
                prompts: ["fixture"],
                sharing: false,
                writeLatestResults: false,
                outputPath,
                providers: [
                    {
                        id: () => "warplyn-offline",
                        callApi: async () => {
                            calls++;
                            return { output: { checks: [{ name: "fixture", pass: calls === 1 }] } };
                        }
                    }
                ],
                tests: [{ assert: [{ type: "javascript", value: gradeEvaluationOutput }] }, { assert: [{ type: "javascript", value: gradeEvaluationOutput }] }]
            },
            { cache: false, maxConcurrency: 1 }
        );
        assert.equal(calls, 2);
        const results = await evaluation.getResults();
        assert.equal(results.filter((result) => result.success).length, 1);
        assert.ok(readFileSync(outputPath, "utf8").includes("Offline integration"));
        const grade = gradeEvaluationOutput({ editorialQuality: "not-evaluated", checks: [{ dimension: "routing", name: "route", pass: true }] });
        assert.equal(grade.routingScore, 1);
        assert.equal(grade.editorialQuality, "not-evaluated");
    }
);


test(
    "offline dashboard separates routing, writing, integration, and human rubrics",
    () => {
        const sample = {
            id: "read",
            category: "selection",
            mode: "offline-fixture",
            status: "completed",
            text: "Synthetic answer",
            checks: [{ dimension: "routing", name: "calls inspect_article", pass: true }],
            routing: {
                calls: [{ capability: "inspect_article", input: {}, status: "completed" }],
                discoveries: [],
                instructionHashes: [{ stage: "assistant", hash: "synthetic-hash" }]
            },
            context: { initialArticleTextIncluded: false, articleReadAttempts: 1, selectionReads: 0 }
        };
        const report = {
            datasetVersion: "1.0.0",
            source: "source",
            createdAt: "today",
            config: { provider: "fixture", model: "MockLanguageModelV3", scenarios: ["read"] },
            usage: { calls: 0, inputTokens: null, outputTokens: null, estimatedDollars: 0, reservedDollars: 0, unknownCalls: 0 },
            results: [sample, { ...sample, sample: 2 }],
            editorialResults: [
                {
                    id: "selection-fidelity",
                    sample: 1,
                    mode: "offline-fixture",
                    status: "passed",
                    latencyMs: 3,
                    attempts: { assistantModelCalls: 0, editorialModelCalls: 1 },
                    stageDiagnostics: [],
                    text: "Synthetic rewrite",
                    checks: [{ dimension: "writing", name: "preserves links", pass: true }],
                    usage: { providerCalls: 0, inputTokens: null, outputTokens: null, costDollars: 0 }
                }
            ],
            integratedResults: [
                {
                    id: "selection-proposal",
                    sample: 1,
                    mode: "offline-integrated",
                    status: "completed",
                    latencyMs: 4,
                    attempts: { assistantModelSteps: 1, generationAttempts: 1, instrumentedModelStages: 2 },
                    stageDiagnostics: [
                        { stage: "assistant_step", outcome: "completed", elapsedMs: 3 },
                    ],
                    checks: [
                        { dimension: "routing", name: "calls generate_proposal", pass: true },
                        { dimension: "completion", name: "artifact persistence", pass: true }
                    ],
                    usage: { providerCalls: 0, inputTokens: null, outputTokens: null, costDollars: 0 }
                }
            ],
            reliabilityResults: [
                {
                    id: "replay-safe-transient",
                    sample: 1,
                    category: "simulated-reliability",
                    mode: "offline-reliability",
                    status: "passed",
                    attempts: { providerAttempts: 2, recoveryRetries: 1 },
                    stageLatencyMs: { kind: "simulated", providerAttempts: [12, 12], retryBackoff: [125], total: 149 },
                    checks: [{ name: "simulated provider attempt count", pass: true }],
                    usage: { providerCalls: 0, inputTokens: null, outputTokens: null, costDollars: 0 }
                }
            ],
            evaluationReportVersion: 2,
            suiteMapVersion: "1.0.0",
            editorialHumanRubrics: { meaning: { criteria: ["Preserves claims."] }, voice: { criteria: ["Preserves tone."] } }
        };
        const html = renderEvaluationDashboard(report, { stale: false, offline: true });
        for (const expected of [
            "Offline deterministic baseline",
            "Dataset 1.0.0",
            "Routing checks",
            "2/2",
            "Route repeatability",
            "1/1",
            "Writing checks",
            "1/1",
            "Integrated outcomes",
            "1/1",
            "Meaning and voice",
            "Not reviewed",
            "Direct Editorial writing",
            "Integrated Assistant and Editorial",
            "Human Editorial rubrics",
            "Meaning / not reviewed",
            "Voice / not reviewed",
            "Effective instruction hashes",
            "Tokens: Unknown input, Unknown output",
            "Evaluation schema: 2. Suite map: 1.0.0.",
            "Simulated reliability",
            "replay-safe-transient / sample 1: pass",
            "Attempts",
            "Stage latency and outcomes",
            "providerAttempts"
        ])
            assert.ok(html.includes(expected), expected);
    }
);
