import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import test from "node:test";
import { evaluationFingerprint, evaluationPackageVersions, evidenceReadiness } from "../release/assistant-evaluation-evidence.mjs";
import { evaluationSuiteMapVersion } from "../release/assistant-evaluation-impact.mjs";
import { matchEvaluationEvidenceSource } from "./assistant-evaluation-source-provenance.mjs";
import { retainEvaluationCoverage } from "../release/release-evaluation-coverage.mjs";


// Product scenarios: application.assistant-evaluation-release-evidence
const config = { provider: "fixture", model: "fixture", liveWorkflow: true, repeats: 1, scenarios: ["read"] };


function repository(t) {
    const cwd = mkdtempSync(join(tmpdir(), "warplyn-evaluation-provenance-"));
    t.after(() => rmSync(cwd, { recursive: true, force: true }));
    const git = (...args) => execFileSync("git", args, { cwd, encoding: "utf8", stdio: "pipe" }).trim();
    const write = (path, content) => {
        mkdirSync(dirname(join(cwd, path)), { recursive: true });
        writeFileSync(join(cwd, path), content);
    };
    const commit = (message) => {
        git("add", ".");
        git("commit", "-m", message);
        return git("rev-parse", "HEAD");
    };
    git("init", "--initial-branch=main");
    git("config", "user.name", "Evaluation test");
    git("config", "user.email", "evaluation@example.test");
    git("config", "commit.gpgsign", "false");
    writeEvaluationInputs(write);
    const source = commit("Evaluated inputs");
    const report = evaluatedReadReport(cwd, source);

    return { cwd, git, write, commit, report };
}


test(
    "evaluation fingerprints include nested fixtures without reading directories as files",
    (t) => {
        const repo = repository(t);
        const path = "packages/ai-evaluation/src/assistant/scenarios/evaluation-scenarios.ts";
        repo.write(path, 'export const scenarios = ["read"];');
        const before = evaluationFingerprint(repo.cwd, config);
        assert.notEqual(before, repo.report.fingerprint);
        repo.write(path, 'export const scenarios = ["read", "selection"];');
        assert.notEqual(evaluationFingerprint(repo.cwd, config), before);
    }
);


function readiness(repo, report, target) {
    const match = matchEvaluationEvidenceSource(report, target, repo.cwd);
    return match.kind === "stale" ? "missing or stale evidence" : evidenceReadiness(report, match.identity, config.scenarios);
}


test(
    "evaluation metadata records locked Promptfoo and AI SDK package versions",
    (t) => {
        const repo = repository(t);
        repo.write(
            "package-lock.json",
            JSON.stringify(
                {
                    packages: {
                        "node_modules/ai": { version: "7.0.58" },
                        "node_modules/promptfoo": { version: "0.126.0" },
                        "node_modules/@ai-sdk/openai": { version: "4.0.36" },
                        "node_modules/@ai-sdk/openai/node_modules/zod": { version: "4.4.0" },
                    }
                }
            )
        );
        assert.deepEqual(
            evaluationPackageVersions(repo.cwd),
            {
                "@ai-sdk/openai": "4.0.36",
                ai: "7.0.58",
                promptfoo: "0.126.0",
            }
        );
    }
);


test(
    "release version updates and standalone tests preserve evidence while dependency updates invalidate it",
    (t) => {
        const repo = repository(t);
        const lock = JSON.parse(readFileSync(join(repo.cwd, "package-lock.json"), "utf8"));
        lock.packages[""] = { version: "1.0.0" };
        lock.packages["packages/electron"] = { version: "1.0.0" };
        repo.write("package-lock.json", JSON.stringify(lock));
        const report = evaluatedReadReport(repo.cwd, repo.commit("Add workspace metadata"));
        assert.equal(readiness(repo, report, report.source), "ready");
        repo.write("package.json", '{"version":"1.0.1"}');
        lock.version = "1.0.1";
        lock.packages[""].version = lock.version;
        lock.packages["packages/electron"].version = lock.version;
        repo.write("package-lock.json", JSON.stringify(lock));
        repo.write("packages/shared/tests/contract.test.ts", "test only");
        assert.equal(readiness(repo, report, repo.commit("Release bump")), "ready");
        lock.packages["node_modules/ai"].version = "8.0.0";
        repo.write("package-lock.json", JSON.stringify(lock));
        assert.equal(readiness(repo, report, repo.commit("Upgrade SDK")), "missing or stale evidence");
    }
);


test(
    "automatic evaluation retains passing checks even if a later green report omits them",
    (t) => {
        const repo = repository(t);
        const save = () => retainEvaluationCoverage(repo.report, repo.cwd);
        save();
        repo.report.results[0].checks.push({ name: "no mutations", pass: true });
        save();
        repo.report.results[0].checks.pop();
        const reduced = /coverage decreased/u;
        assert.throws(save, reduced);
        assert.throws(save, reduced);
    }
);


test(
    "notes-only commits reuse the passing evidence while preserving its original evaluated SHA",
    (t) => {
        const repo = repository(t);
        repo.write("release-notes/1.0.1.json", "unreviewed draft");
        const target = repo.commit("Add release notes");
        const original = JSON.stringify(repo.report);
        const match = matchEvaluationEvidenceSource(repo.report, target, repo.cwd);
        assert.equal(match.kind, "identical-inputs");
        assert.equal(match.identity.source, repo.report.source);
        assert.notEqual(match.identity.source, target);
        assert.equal(readiness(repo, repo.report, target), "ready");
        assert.equal(JSON.stringify(repo.report), original);
    }
);


test(
    "a previously verified report remains reusable after verification-only tooling changes",
    (t) => {
        const repo = repository(t);
        assert.equal(matchEvaluationEvidenceSource(repo.report, repo.report.source, repo.cwd).kind, "exact");
        repo.write("scripts/evaluation/release/assistant-evaluation-release.mjs", 'export const inspector = "after";');
        repo.write("docs/development/review.md", "New verification guidance");
        const target = repo.commit("Improve verification, not evaluated behavior");
        assert.notEqual(evaluationFingerprint(repo.cwd, config), repo.report.fingerprint);
        assert.equal(readiness(repo, repo.report, target), "ready");
    }
);


test(
    "runtime, shared, SDK lockfile, execution and grading changes invalidate reuse",
    (t) => {
        for (const path of [
            "packages/server/src/prompt.ts",
            "packages/shared/src/contract.ts",
            "package-lock.json",
            "scripts/evaluation/live/assistant-evaluation.mjs",
            "scripts/evaluation/live/assistant-evaluation-grading.mjs",
            "assistant-evaluation.example.json",
            "packages/server/package.json",
            "packages/shared/tsconfig.json"
        ]) {
            const repo = repository(t);
            matchEvaluationEvidenceSource(repo.report, repo.report.source, repo.cwd);
            repo.write(path, "Changed evaluated input");
            const target = repo.commit("Change evaluated inputs");
            assert.equal(readiness(repo, repo.report, target), "missing or stale evidence", path);
        }
    }
);


test(
    "cached provenance cannot be reused when its bound input digest is altered",
    (t) => {
        const repo = repository(t);
        matchEvaluationEvidenceSource(repo.report, repo.report.source, repo.cwd);
        repo.write("scripts/evaluation/release/assistant-evaluation-release.mjs", "Changed inspector");
        const target = repo.commit("Inspector only");
        const directory = join(repo.cwd, ".git/assistant-evaluation-provenance");
        const path = join(directory, readdirSync(directory)[0]);
        const proof = JSON.parse(readFileSync(path, "utf8"));
        proof.inputTree = "not-the-captured-inputs";
        writeFileSync(path, JSON.stringify(proof));
        assert.equal(readiness(repo, repo.report, target), "missing or stale evidence");
    }
);


test(
    "dirty, staged and untracked evaluated inputs cannot reuse old evidence",
    (t) => {
        const repo = repository(t);
        matchEvaluationEvidenceSource(repo.report, repo.report.source, repo.cwd);
        repo.write("release-notes/1.0.1.json", "draft");
        const target = repo.commit("Notes only");
        repo.write("packages/server/src/prompt.ts", "Uncommitted behavior");
        assert.equal(readiness(repo, repo.report, target), "missing or stale evidence");
        repo.git("add", "packages/server/src/prompt.ts");
        assert.equal(readiness(repo, repo.report, target), "missing or stale evidence");
        repo.git("restore", "--staged", "packages/server/src/prompt.ts");
        repo.git("restore", "packages/server/src/prompt.ts");
        repo.write("packages/server/src/new-runtime.ts", "Untracked behavior");
        assert.equal(readiness(repo, repo.report, target), "missing or stale evidence");
    }
);


test(
    "unrelated source, edited reports and missing clean provenance fail closed",
    (t) => {
        const repo = repository(t);
        matchEvaluationEvidenceSource(repo.report, repo.report.source, repo.cwd);
        repo.write("scripts/evaluation/release/assistant-evaluation-release.mjs", "Inspector changed");
        const target = repo.commit("Inspector only");
        assert.equal(readiness(repo, { ...repo.report, createdAt: "edited" }, target), "missing or stale evidence");
        assert.equal(readiness(repo, { ...repo.report, cleanSource: false }, target), "missing or stale evidence");
        repo.git("checkout", "--orphan", "unrelated");
        const unrelated = repo.commit("Unrelated history with identical files");
        assert.equal(readiness(repo, repo.report, unrelated), "missing or stale evidence");
    }
);


test(
    "failed samples, missing repeats and unknown usage remain blocking after notes-only commits",
    (t) => {
        const repo = repository(t);
        repo.write("release-notes/1.0.1.json", "draft");
        const target = repo.commit("Notes only");
        const failed = structuredClone(repo.report);
        failed.results[0].checks[0].pass = false;
        assert.equal(readiness(repo, failed, target), "missing or failed scenario: read");
        const repeats = { ...repo.report, config: { ...config, repeatScenarios: ["read"] } };
        repeats.fingerprint = evaluationFingerprint(repo.cwd, repeats.config);
        assert.equal(readiness(repo, repeats, target), "missing or failed scenario: read");
        const unknown = { ...repo.report, usage: { unknownCalls: 1, reservedDollars: 0 } };
        assert.equal(readiness(repo, unknown, target), "unresolved model usage");
    }
);


function writeEvaluationInputs(write) {
    write(".gitignore", ".assistant-evaluations/\n");
    write("package.json", '{"version":"1.0.0"}');
    write(
        "package-lock.json",
        JSON.stringify(
            {
                packages: {
                    "node_modules/ai": { version: "7.0.58" },
                    "node_modules/promptfoo": { version: "0.126.0" },
                }
            }
        )
    );
    write("packages/server/package.json", '{"name":"server"}');
    write("packages/shared/tsconfig.json", '{"compilerOptions":{}}');
    write("assistant-evaluation.example.json", JSON.stringify(config));
    write("packages/server/src/prompt.ts", 'export const prompt = "Read only what is needed";');
    write("packages/shared/src/contract.ts", 'export const contract = "bounded";');
    write("scripts/evaluation/live/assistant-evaluation.mjs", 'export const execution = "live";');
    write("scripts/evaluation/live/assistant-evaluation-grading.mjs", 'export const rubric = "strict";');
    write("scripts/evaluation/release/assistant-evaluation-release.mjs", 'export const inspector = "before";');

}


function evaluatedReadReport(cwd, source) {
    const report = {
        evaluationReportVersion: 2,
        suiteMapVersion: evaluationSuiteMapVersion,
        datasetVersion: "1.0.0",
        rubric: "fixture-rubric-v1",
        packageVersions: evaluationPackageVersions(cwd),
        samplePlan: { liveSamples: { repeatCounts: { read: 1 }, expectedSamples: 1 } },
        source,
        cleanSource: true,
        config,
        fingerprint: evaluationFingerprint(cwd, config),
        createdAt: "2026-12-13T00:00:00Z",
        usage: { unknownCalls: 0, reservedDollars: 0 },
        results: [
            {
                id: "read",
                sample: 1,
                status: "completed",
                failureOrigin: "none",
                failureCategory: null,
                checks: [{ name: "read", pass: true }],
                attempts: { assistantModelSteps: 1, generationAttempts: 0, instrumentedModelStages: 1 },
                stageDiagnostics: []
            }
        ]
    };
    return report;
}
