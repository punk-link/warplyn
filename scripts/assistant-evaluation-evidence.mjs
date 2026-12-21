import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const evaluationSourcePaths = ["packages/server/src", "packages/shared/src", "scripts", "package.json", "package-lock.json", ".gitignore"];


export function evaluationGit(cwd, ...args) {
    return execFileSync("git", args, { cwd, encoding: "utf8", maxBuffer: 8_000_000 }).trim();
}


export function evaluationPackageVersions(cwd) {
    const lock = JSON.parse(readFileSync(join(cwd, "package-lock.json"), "utf8"));
    return Object.fromEntries(Object.entries(lock.packages ?? {})
        .filter(([path, entry]) => (path === "node_modules/ai" || path === "node_modules/promptfoo" ||
            path.startsWith("node_modules/@ai-sdk/") && !path.slice("node_modules/@ai-sdk/".length).includes("/node_modules/")) &&
            typeof entry?.version === "string")
        .map(([path, entry]) => [path.slice("node_modules/".length), entry.version])
        .sort(([left], [right]) => left.localeCompare(right)));
}


export function evaluationSourceClean(cwd) {
    return evaluationGit(cwd, "status", "--porcelain", "--untracked-files=normal", "--", ...evaluationSourcePaths).length === 0;
}


export function evaluationFingerprint(cwd, config) {
    const hash = createHash("sha256");
    hash.update(JSON.stringify(config));
    const files = evaluationGit(cwd, "ls-files", "--cached", "--others", "--exclude-standard", "-z",
        ...evaluationSourcePaths)
        .split(String.fromCharCode(0)).filter(Boolean);
    const fixtures = join(cwd, "packages/server/src/test-support/assistant-evaluation");
    if (existsSync(fixtures))
        for (const name of readdirSync(fixtures))
            files.push(`packages/server/src/test-support/assistant-evaluation/${name}`);

    for (const path of [...new Set(files)].sort()) {
        hash.update(path);
        hash.update(existsSync(join(cwd, path)) ? readFileSync(join(cwd, path)) : "deleted");
    }

    return hash.digest("hex");
}


export function evaluationRubric(cwd, config) {
    const hash = createHash("sha256");
    hash.update(JSON.stringify(config));
    for (const name of ["evaluation-scenarios.ts", "evaluation-assertions.ts", "editorial-evaluation-scenarios.ts",
        "editorial-evaluation-grading.ts"]) {
        hash.update(readFileSync(join(cwd, "packages/server/src/test-support/assistant-evaluation", name)));
    }

    return hash.digest("hex");
}


export function evidenceReadiness(report, identity, scenarios) {
    if (!report || report.source !== identity.source || report.fingerprint !== identity.fingerprint)
        return "missing or stale evidence";

    if (!report.config || !Array.isArray(report.results) || !report.usage ||
        !Number.isFinite(report.usage.unknownCalls) || !Number.isFinite(report.usage.reservedDollars))
        return "invalid evidence";

    if (report.usage.unknownCalls || report.usage.reservedDollars > 0)
        return "unresolved model usage";

    for (const id of scenarios) {
        const samples = report.results.filter((result) => result.id === id);
        let expected = report.config.repeats ?? 1;
        if (report.config.repeatScenarios?.includes(id))
            expected = Math.max(2, expected);

        if (samples.length < expected || samples.some((sample) => sample.status === "skipped" ||
            !Array.isArray(sample.checks) || !sample.checks.length || sample.checks.some((check) => !check.pass)))
            return `missing or failed scenario: ${id}`;
    }

    if (!report.config.liveWorkflow)
        return "complete live workflow evidence required";

    return "ready";
}
