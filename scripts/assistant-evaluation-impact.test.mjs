import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { changedAiDependencies, classifyAssistantImpact } from "./assistant-evaluation-impact.mjs";
import { evidenceReadiness } from "./assistant-evaluation-evidence.mjs";

test("release selection and the runnable example cover the same curated scenarios", () => {
    const config = JSON.parse(readFileSync(new URL("../assistant-evaluation.example.json", import.meta.url), "utf8"));
    const impact = classifyAssistantImpact(["packages/server/src/application/assistant/example.ts"]);
    assert.equal(config.scenarios.length, 22);
    assert.deepEqual(new Set(impact.scenarios), new Set(config.scenarios));
    assert.ok(config.repeatScenarios.every((id) => config.scenarios.includes(id)));
});

test("Assistant impact distinguishes decisions, execution, UI, uncertainty and unrelated changes", () => {
    assert.equal(classifyAssistantImpact(["site/index.html", "docs/example.md"]).relevant, false);
    assert.equal(classifyAssistantImpact(["packages/server/src/application/assistant/requests/example.ts"]).live, true);
    assert.equal(classifyAssistantImpact(["packages/server/src/application/editorial/example.ts"]).live, true);
    const ui = classifyAssistantImpact(["packages/web/src/workspace/components/AssistantPanel.tsx"]);
    assert.equal(ui.live, false);
    assert.equal(ui.checks.browser, true);
    assert.equal(classifyAssistantImpact(["packages/shared/src/contracts/example.ts"]).uncertain, true);
    assert.equal(classifyAssistantImpact([], [], false).uncertain, true);
});

test("lockfile classification ignores unrelated dependencies and catches nested provider changes", () => {
    const before = { packages: { "node_modules/ai": { version: "1" }, "node_modules/example": { version: "1" },
        "node_modules/tool/node_modules/@ai-sdk/openai": { version: "1" } } };
    const after = structuredClone(before);
    after.packages["node_modules/example"].version = "2";
    assert.deepEqual(changedAiDependencies(before, after), []);
    after.packages["node_modules/tool/node_modules/@ai-sdk/openai"].version = "2";
    assert.equal(changedAiDependencies(before, after).length, 1);
    assert.equal(classifyAssistantImpact([], changedAiDependencies(before, after)).live, true);
});

test("release evidence retains failures across repeats and rejects stale, incomplete and simulated evidence", () => {
    const identity = { source: "source", fingerprint: "fingerprint" };
    const report = { ...identity, config: { liveWorkflow: true }, usage: { unknownCalls: 0, reservedDollars: 0 },
        results: [{ id: "case", status: "completed", checks: [{ pass: true }] }] };
    assert.equal(evidenceReadiness(report, identity, ["case"]), "ready");
    report.config.repeatScenarios = ["case"];
    assert.notEqual(evidenceReadiness(report, identity, ["case"]), "ready");
    report.config.repeatScenarios = [];
    assert.notEqual(evidenceReadiness(report, { ...identity, source: "changed" }, ["case"]), "ready");
    assert.notEqual(evidenceReadiness(report, identity, ["missing"]), "ready");
    report.results.unshift({ id: "case", status: "completed", checks: [{ pass: false }] });
    assert.notEqual(evidenceReadiness(report, identity, ["case"]), "ready");
});
