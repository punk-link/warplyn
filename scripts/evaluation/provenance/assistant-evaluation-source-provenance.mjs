import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { evaluationFingerprint, evaluationGit, evaluationSourceClean } from "../release/assistant-evaluation-evidence.mjs";


const runtimePaths = [
    "packages/server",
    "packages/ai-evaluation",
    "packages/shared",
    "scripts/evaluation/live/assistant-evaluation.mjs",
    "scripts/evaluation/live/assistant-evaluation-live-provider.mjs",
    "scripts/evaluation/live/assistant-evaluation-grading.mjs",
    "assistant-evaluation.example.json",
    "tsconfig.json",
    "package.json",
    "package-lock.json",
    ".gitignore",
];
const commitPattern = /^[a-f0-9]{40,64}$/u;


function digest(value) {
    return createHash("sha256").update(value).digest("hex");
}


function inputTree(source, cwd) {
    return digest(evaluationGit(cwd, "ls-tree", "-r", "-z", source, "--", ...runtimePaths));
}


function provenancePath(report, cwd) {
    const directory = resolve(cwd, evaluationGit(cwd, "rev-parse", "--git-path", "assistant-evaluation-provenance"));
    return { directory, path: resolve(directory, `${digest(JSON.stringify(report))}.json`) };
}


function readProvenance(path) {
    try {
        return existsSync(path) ? JSON.parse(readFileSync(path, "utf8")) : undefined;
    } catch {
        return undefined;
    }
}


function verifyInputTree(report, target, cwd) {
    evaluationGit(cwd, "merge-base", "--is-ancestor", report.source, target);
    evaluationGit(cwd, "merge-base", "--is-ancestor", target, "HEAD");
    const dirty = evaluationGit(cwd, "status", "--porcelain", "--untracked-files=normal", "--", ...runtimePaths);
    if (dirty)
        return undefined;

    const captured = inputTree(report.source, cwd);
    if (inputTree(target, cwd) !== captured || inputTree("HEAD", cwd) !== captured)
        return undefined;

    return captured;
}


function captureProvenance(report, fingerprint, captured, location, cwd) {
    if (report.cleanSource !== true || report.fingerprint !== fingerprint || !evaluationSourceClean(cwd))
        return undefined;

    const provenance = { version: 1, reportHash: digest(JSON.stringify(report)), source: report.source, inputTree: captured };
    mkdirSync(location.directory, { recursive: true });
    const temporary = `${location.path}.${process.pid}.tmp`;
    writeFileSync(temporary, `${JSON.stringify(provenance, null, 2)}\n`, { mode: 0o600 });
    renameSync(temporary, location.path);

    return provenance;
}


export function matchEvaluationEvidenceSource(report, target, cwd = process.cwd()) {
    const fingerprint = evaluationFingerprint(cwd, report?.config ?? {});
    const fallback = { identity: { source: target, fingerprint }, kind: "stale" };
    if (!report || !commitPattern.test(report.source) || !commitPattern.test(target))
        return fallback;

    try {
        const captured = verifyInputTree(report, target, cwd);
        if (!captured)
            return fallback;

        const location = provenancePath(report, cwd);
        const provenance = readProvenance(location.path) ?? captureProvenance(report, fingerprint, captured, location, cwd);
        if (report.source === target && report.fingerprint === fingerprint)
            return { identity: { source: target, fingerprint }, kind: "exact" };

        const trusted = hasTrustedProvenance(report, provenance, captured);
        if (trusted)
            return { identity: { source: report.source, fingerprint: report.fingerprint }, kind: "identical-inputs" };
    } catch {
        return fallback;
    }

    return fallback;
}


function hasTrustedProvenance(report, provenance, captured) {
    return report.cleanSource === true && provenance?.version === 1 &&
        provenance.reportHash === digest(JSON.stringify(report)) && provenance.source === report.source && provenance.inputTree === captured;
}
