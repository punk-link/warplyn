import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { selectEvaluationBaseline } from "./assistant-evaluation-baseline.mjs";
import { createEvaluationDashboard } from "../reporting/assistant-evaluation-dashboard.mjs";
import { evaluationSourceClean } from "./assistant-evaluation-evidence.mjs";

const config = { provider: "openai", model: "fixture", liveWorkflow: true };
const sample = {
    id: "read",
    status: "completed",
    category: "selection",
    mode: "live-workflow",
    text: "Synthetic result.",
    calls: [],
    checks: [{ name: "read", pass: true }]
};


function repository(t) {
    const cwd = mkdtempSync(join(tmpdir(), "warplyn-evaluation-baseline-"));
    t.after(() => rmSync(cwd, { recursive: true, force: true }));
    const git = (...args) => execFileSync("git", args, { cwd, encoding: "utf8", stdio: "pipe" }).trim();
    git("init", "--initial-branch=main");
    git("config", "user.name", "Evaluation test");
    git("config", "user.email", "evaluation@example.test");
    git("config", "commit.gpgsign", "false");
    writeFileSync(join(cwd, ".gitignore"), ".assistant-evaluations/\n");
    mkdirSync(join(cwd, "release-notes"));
    mkdirSync(join(cwd, ".assistant-evaluations"));
    let sequence = 0;
    const commit = (version) => {
        writeFileSync(join(cwd, "package.json"), JSON.stringify({ version }));
        writeFileSync(join(cwd, "fixture.txt"), String(sequence++));
        git("add", ".");
        git("commit", "-m", "Fixture source");

        return git("rev-parse", "HEAD");
    };
    commit("0.0.0");
    const release = (version, security = false) => {
        const source = commit(version);
        const record = { version, sourceCommit: source, reviewed: true, security };
        writeFileSync(join(cwd, "release-notes", `${version}.json`), JSON.stringify(record));
        git("add", ".");
        git("commit", "-m", "Reviewed release");
        let tag = `v${version}`;
        if (security && version.includes("-preview."))
            tag += ".security";

        git("tag", "-a", tag, "-m", "Release");

        return { tag, source, commit: git("rev-parse", "HEAD") };
    };
    const report = (source, extra = {}) => ({
        source,
        cleanSource: true,
        rubric: "rubric",
        config,
        createdAt: "2026-12-01T00:00:00Z",
        results: [sample],
        usage: { estimatedDollars: 0, reservedDollars: 0, unknownCalls: 0, calls: 0, inputTokens: 0, outputTokens: 0 },
        ...extra
    });
    const archive = (name, value) => writeFileSync(join(cwd, ".assistant-evaluations", name), JSON.stringify(value));

    return { cwd, git, commit, release, report, archive };
}


test(
    "default baseline uses the previous tagged release's source archive and preserves failed repeats",
    (t) => {
        const repo = repository(t);
        const older = repo.release("1.0.0");
        const previous = repo.release("1.0.1");
        const candidate = repo.report(repo.commit("1.0.2"));
        repo.archive("older.json", repo.report(older.source));
        repo.archive("release.json", repo.report(previous.source));
        repo.archive(
            "newer-failure.json",
            repo.report(
                previous.source,
                {
                    createdAt: "2026-12-02T00:00:00Z",
                    results: [sample, { ...sample, checks: [{ pass: false }] }]
                }
            )
        );
        repo.archive("wrong-model.json", repo.report(previous.source, { config: { ...config, model: "other" } }));
        const selection = selectEvaluationBaseline(candidate, { cwd: repo.cwd });
        assert.ok(selection.message.includes("v1.0.1"));
        assert.equal(selection.baseline.source, previous.source);
        assert.equal(selection.baseline.results.length, 2);
        assert.equal(selection.baseline.results[1].checks[0].pass, false);
        repo.archive("latest.json", candidate);
        const messages = [];
        const print = (message) => messages.push(message);
        const path = createEvaluationDashboard([], repo.cwd, print);
        assert.equal(messages[0], "Dashboard generated: full suite.");
        assert.ok(messages[1].includes("Baseline release v1.0.1"));
        assert.equal(messages[2], `Open ${path}`);
        const html = readFileSync(path, "utf8");
        assert.ok(html.includes("Baseline release v1.0.1"));
        assert.ok(html.includes("Baseline: pass, fail; candidate: pass"));
        createEvaluationDashboard(["--baseline", ".assistant-evaluations/older.json"], repo.cwd, print);
        assert.ok(readFileSync(path, "utf8").includes(`Explicit baseline: ${older.source}`));
        const originalFullRun = readFileSync(join(repo.cwd, ".assistant-evaluations/latest.json"), "utf8");
        repo.archive("latest-targeted.json", candidate);
        createEvaluationDashboard([], repo.cwd, print);
        assert.equal(readFileSync(join(repo.cwd, ".assistant-evaluations/latest.json"), "utf8"), originalFullRun);
        assert.ok(readFileSync(path, "utf8").includes('href="dashboard-targeted.html"'));
        const targeted = readFileSync(join(repo.cwd, ".assistant-evaluations/dashboard-targeted.html"), "utf8");
        assert.ok(targeted.includes("Targeted retest"));
        assert.ok(targeted.includes('href="promptfoo-targeted.html"'));
        const atRelease = selectEvaluationBaseline(repo.report(previous.commit), { cwd: repo.cwd });
        assert.equal(atRelease.baseline.source, older.source);
    }
);

test(
    "missing, dirty, legacy, malformed and incompatible archives do not fall back to an older release",
    (t) => {
        const repo = repository(t);
        const older = repo.release("1.0.0");
        const previous = repo.release("1.0.1");
        const candidate = repo.report(repo.commit("1.0.2"));
        repo.archive("older.json", repo.report(older.source));
        repo.archive("dirty.json", repo.report(previous.source, { cleanSource: false }));
        repo.archive("legacy.json", repo.report(previous.source, { cleanSource: undefined }));
        repo.archive("rubric.json", repo.report(previous.source, { rubric: "other" }));
        repo.archive("model.json", repo.report(previous.source, { config: { ...config, model: "other" } }));
        repo.archive("malformed.json", repo.report(previous.source, { results: [{}] }));
        writeFileSync(join(repo.cwd, ".assistant-evaluations", "broken.json"), "{");
        const selection = selectEvaluationBaseline(candidate, { cwd: repo.cwd });
        assert.equal(selection.baseline, undefined);
        assert.ok(selection.message.includes("v1.0.1"));
        assert.ok(selection.message.includes("no compatible clean-source"));
        repo.archive("tag-source.json", repo.report(previous.commit));
        assert.equal(selectEvaluationBaseline(candidate, { cwd: repo.cwd }).baseline.source, previous.commit);
    }
);

test(
    "stable and preview candidates use their local release channel and ignore unrelated branch tags",
    (t) => {
        const repo = repository(t);
        const stable = repo.release("1.0.0");
        const preview = repo.release("1.0.1-preview.1", true);
        const stableCandidate = repo.report(repo.commit("1.0.10"));
        repo.git("checkout", "-b", "unrelated", stable.commit);
        repo.release("1.0.9");
        repo.git("checkout", "main");
        repo.archive("stable.json", repo.report(stable.source));
        repo.archive("preview.json", repo.report(preview.source));
        assert.equal(selectEvaluationBaseline(stableCandidate, { cwd: repo.cwd }).baseline.source, stable.source);
        const previewCandidate = repo.report(repo.commit("1.1.0-preview.2"));
        assert.equal(selectEvaluationBaseline(previewCandidate, { cwd: repo.cwd }).baseline.source, preview.source);
    }
);


test(
    "an unreviewed tag cannot supply a release baseline even when it has compatible evaluation results",
    (t) => {
        const repo = repository(t);
        const previous = repo.release("1.0.1");
        const unreviewedSource = repo.commit("1.0.2");
        writeFileSync(
            join(repo.cwd, "release-notes/1.0.2.json"),
            JSON.stringify(
                {
                    version: "1.0.2",
                    sourceCommit: unreviewedSource,
                    reviewed: false,
                    security: false,
                }
            )
        );
        repo.git("add", ".");
        repo.git("commit", "-m", "Unreviewed draft");
        repo.git("tag", "v1.0.2");
        const candidate = repo.report(repo.commit("1.0.3"));
        repo.archive("previous.json", repo.report(previous.source));
        repo.archive("unreviewed.json", repo.report(unreviewedSource));
        assert.equal(selectEvaluationBaseline(candidate, { cwd: repo.cwd }).baseline.source, previous.source);
        const unresolved = selectEvaluationBaseline({ ...candidate, source: "unknown" }, { cwd: repo.cwd });
        assert.equal(unresolved.baseline, undefined);
        assert.ok(unresolved.message.includes("Could not resolve"));
    }
);

test(
    "a dirty candidate at a release commit can compare against that release, while explicit overrides need no Git history",
    (t) => {
        const repo = repository(t);
        const previous = repo.release("1.0.0");
        repo.archive("release.json", repo.report(previous.source));
        const candidate = repo.report(previous.commit, { cleanSource: false });
        assert.equal(selectEvaluationBaseline(candidate, { cwd: repo.cwd }).baseline.source, previous.source);
        repo.archive("explicit.json", repo.report("deliberate-override", { config: { ...config, model: "different" } }));
        const selection = selectEvaluationBaseline({}, { cwd: repo.cwd, baselinePath: ".assistant-evaluations/explicit.json" });
        assert.equal(selection.baseline.source, "deliberate-override");
        assert.ok(selection.message.includes("comparison disabled"));
        const noTags = selectEvaluationBaseline(repo.report(repo.git("rev-list", "--max-parents=0", "HEAD")), { cwd: repo.cwd });
        assert.equal(noTags.baseline, undefined);
        assert.ok(noTags.message.includes("No previous eligible release"));
    }
);


test(
    "release drafts do not invalidate clean evaluated inputs, while changed or untracked source does",
    (t) => {
        const repo = repository(t);
        mkdirSync(join(repo.cwd, "packages/server/src"), { recursive: true });
        const source = join(repo.cwd, "packages/server/src/fixture.ts");
        writeFileSync(source, "committed source");
        repo.commit("1.0.1");
        assert.equal(evaluationSourceClean(repo.cwd), true);
        writeFileSync(join(repo.cwd, "release-notes/1.0.2.json"), "draft release notes");
        assert.equal(evaluationSourceClean(repo.cwd), true);
        writeFileSync(source, "edited source");
        assert.equal(evaluationSourceClean(repo.cwd), false);
        writeFileSync(source, "committed source");
        writeFileSync(join(repo.cwd, "packages/server/src/new.ts"), "untracked source");
        assert.equal(evaluationSourceClean(repo.cwd), false);
    }
);
