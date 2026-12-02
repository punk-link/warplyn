import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { renderEvaluationDashboard } from "./assistant-evaluation-dashboard.mjs";
import { gradeEvaluationOutput } from "./assistant-evaluation-grading.mjs";

test("local dashboard preserves repeated failures, unknown cost, skips and stale evidence without scripts", () => {
    const sample = { id: "case", category: "recovery", mode: "fixture-capabilities", status: "completed",
        checks: [{ name: "retry", pass: false }], calls: [], text: "<script>private</script>", latencyMs: 12,
        artifacts: [{ kind: "proposal", content: "<script>synthetic proposal</script>" }] };
    const report = { source: "candidate", createdAt: "today", config: { provider: "fixture", model: "offline" },
        usage: { estimatedDollars: 0.01, reservedDollars: 0, unknownCalls: 1 },
        results: [sample, { ...sample, checks: [{ name: "retry", pass: true }] }, { ...sample, status: "skipped", checks: [] }] };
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
});

test("Promptfoo custom provider, function assertion, no-cache and static HTML export work offline", async (t) => {
    const directory = mkdtempSync(join(tmpdir(), "warplyn-promptfoo-evaluation-"));
    t.after(() => rmSync(directory, { recursive: true, force: true }));
    process.env.PROMPTFOO_DISABLE_TELEMETRY = "true";
    process.env.PROMPTFOO_DISABLE_UPDATE = "true";
    process.env.PROMPTFOO_CONFIG_DIR = directory;
    const { evaluate } = await import("promptfoo");
    let calls = 0;
    const outputPath = join(directory, "results.html");
    const evaluation = await evaluate({ description: "Offline integration", prompts: ["fixture"], sharing: false, writeLatestResults: false, outputPath,
        providers: [{ id: () => "warplyn-offline", callApi: async () => {
            calls++;
            return { output: { checks: [{ name: "fixture", pass: calls === 1 }] } };
        } }],
        tests: [{ assert: [{ type: "javascript", value: gradeEvaluationOutput }] },
            { assert: [{ type: "javascript", value: gradeEvaluationOutput }] }] },
    { cache: false, maxConcurrency: 1 });
    assert.equal(calls, 2);
    const results = await evaluation.getResults();
    assert.equal(results.filter((result) => result.success).length, 1);
    assert.ok(readFileSync(outputPath, "utf8").includes("Offline integration"));
});
