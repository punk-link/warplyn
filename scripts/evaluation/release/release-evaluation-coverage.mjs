import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { evaluationGit, evidenceReadiness } from "./assistant-evaluation-evidence.mjs";


function passingChecks(report) {
    return report.results.flatMap(
        (sample) => sample.checks.map(
            (check) => createHash("sha256").update(JSON.stringify([sample.id, sample.sample, check.dimension, check.name])).digest("hex")
        )
    );
}


export function retainEvaluationCoverage(report, cwd) {
    if (!report?.cleanSource || !Array.isArray(report.config?.scenarios))
        return;

    const identity = { source: report.source, fingerprint: report.fingerprint };
    if (evidenceReadiness(report, identity, report.config.scenarios) !== "ready")
        return;

    const path = resolve(cwd, evaluationGit(cwd, "rev-parse", "--git-path", "release-evaluation-coverage.json"));
    const checks = passingChecks(report);
    const current = new Set(checks);
    if (existsSync(path)) {
        const prior = JSON.parse(readFileSync(path, "utf8"));
        assert(
            prior.checks.every((check) => current.has(check)),
            "Assistant evaluation coverage decreased. Review changed scenarios, repeats and checks before releasing."
        );
    }

    const temporary = `${path}.${process.pid}.tmp`;
    writeFileSync(temporary, JSON.stringify({ source: report.source, checks }), { mode: 0o600 });
    renameSync(temporary, path);
}
