import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { reviewAssistantEvaluation } from "./assistant-evaluation-release.mjs";
import { classifyAssistantImpact } from "./assistant-evaluation-impact.mjs";
import { evaluationFingerprint } from "./assistant-evaluation-evidence.mjs";

test("release impact uses both range endpoints, includes deleted owners, and binds manual gaps to the source", (t) => {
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
    writeFileSync(join(cwd, ".git/assistant-evaluation-override.json"), JSON.stringify({
        ...record, source: record.sourceCommit, reason: "Pilot pending; manually reviewed tool behavior." }));
    assert.throws(() => reviewAssistantEvaluation(record, options), needsReviewPattern);
    assert.ok(reviewAssistantEvaluation(record, { ...options, manual: true }).override);
    assert.throws(() => reviewAssistantEvaluation({ ...record, sourceCommit: "unknown" }, { ...options, manual: true }), needsReviewPattern);
});


// Product scenarios: application.assistant-evaluation-release-evidence
test("the release gate accepts a notes-only descendant and rejects dirty evaluated inputs even with an identical raw fingerprint", (t) => {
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
    const owner = "packages/server/src/application/assistant/prompt.ts";
    mkdirSync(join(cwd, "packages/server/src/application/assistant"), { recursive: true });
    writeFileSync(join(cwd, owner), "before");
    const previousCommit = commit("Baseline");
    writeFileSync(join(cwd, owner), "after");
    const evaluatedSource = commit("Evaluated behavior");
    const scenarios = classifyAssistantImpact([owner]).scenarios;
    const config = { provider: "fixture", model: "fixture", liveWorkflow: true, repeats: 1, scenarios };
    const evidence = { source: evaluatedSource, cleanSource: true, config, fingerprint: evaluationFingerprint(cwd, config),
        createdAt: "2026-12-13T00:00:00Z", usage: { unknownCalls: 0, reservedDollars: 0 },
        results: scenarios.map((id) => ({ id, status: "completed", checks: [{ name: "observed behavior", pass: true }] })) };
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
    git("update-index", "--chmod=+x", owner);
    assert.equal(evaluationFingerprint(cwd, config), evidence.fingerprint);
    const blockedPattern = /Assistant evidence needs review/u;
    assert.throws(() => reviewAssistantEvaluation({ previousCommit, sourceCommit: evaluatedSource }, options), blockedPattern);
});
