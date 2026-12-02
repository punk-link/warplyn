import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { reviewAssistantEvaluation } from "./assistant-evaluation-release.mjs";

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
