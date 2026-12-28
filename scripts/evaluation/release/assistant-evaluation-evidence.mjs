import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, relative } from "node:path";
import { evaluationSuiteMapVersion } from "./assistant-evaluation-impact.mjs";

const evaluationSourcePaths = [
    "packages/server",
    "packages/ai-evaluation",
    "packages/shared/src",
    "scripts",
    "tsconfig.json",
    "package.json",
    "package-lock.json",
    ".gitignore"
];


export function evaluationGit(cwd, ...args) {
    return execFileSync("git", args, { cwd, encoding: "utf8", maxBuffer: 8_000_000 }).trim();
}


export function evaluationPackageVersions(cwd) {
    const lock = JSON.parse(readFileSync(join(cwd, "package-lock.json"), "utf8"));
    return Object.fromEntries(
        Object.entries(lock.packages ?? {})
            .filter(
                ([path, entry]) => (path === "node_modules/ai" || path === "node_modules/promptfoo" ||
            path.startsWith("node_modules/@ai-sdk/") && !path.slice("node_modules/@ai-sdk/".length).includes("/node_modules/")) &&
            typeof entry?.version === "string"
            )
            .map(([path, entry]) => [path.slice("node_modules/".length), entry.version])
            .sort(([left], [right]) => left.localeCompare(right))
    );
}


export function hasValidEvaluationVersionMetadata(report, requiredVersions = []) {
    const versionFields = new Set(["datasetVersion", "rubric", ...requiredVersions]);
    if (!report || report.evaluationReportVersion !== 2 || report.suiteMapVersion !== evaluationSuiteMapVersion ||
        [...versionFields].some((field) => typeof report[field] !== "string" || !report[field].trim()) ||
        !report.packageVersions || typeof report.packageVersions !== "object" || Array.isArray(report.packageVersions))
        return false;

    const packages = Object.entries(report.packageVersions);

    return packages.length > 0 && packages.every(
        ([name, version]) => name.trim().length > 0 &&
        typeof version === "string" && version.trim().length > 0
    );
}


export function evaluationSourceClean(cwd) {
    return evaluationGit(cwd, "status", "--porcelain", "--untracked-files=normal", "--", ...evaluationSourcePaths).length === 0;
}


export function evaluationFingerprint(cwd, config) {
    const hash = createHash("sha256");
    hash.update(JSON.stringify(config));
    const files = evaluationGit(
        cwd,
        "ls-files",
        "--cached",
        "--others",
        "--exclude-standard",
        "-z",
        ...evaluationSourcePaths
    )
        .split(String.fromCharCode(0)).filter(Boolean);
    const fixtures = join(cwd, "packages/ai-evaluation/src");
    if (existsSync(fixtures))
        for (const entry of readdirSync(fixtures, { recursive: true, withFileTypes: true }))
            if (entry.isFile())
                files.push(relative(cwd, join(entry.parentPath, entry.name)).replaceAll("\\", "/"));

    for (const path of [...new Set(files)].sort()) {
        hash.update(path);
        hash.update(existsSync(join(cwd, path)) ? readFileSync(join(cwd, path)) : "deleted");
    }

    return hash.digest("hex");
}


export function evaluationRubric(cwd, config) {
    const hash = createHash("sha256");
    hash.update(JSON.stringify(config));
    for (const name of [
        "assistant/scenarios/evaluation-scenarios.ts",
        "assistant/scenarios/formatting-evaluation-scenarios.ts",
        "assistant/grading/evaluation-assertions.ts",
        "editorial/scenarios/editorial-evaluation-scenarios.ts",
        "editorial/grading/editorial-evaluation-grading.ts"
    ]) {
        hash.update(readFileSync(join(cwd, "packages/ai-evaluation/src", name)));
    }

    return hash.digest("hex");
}


export function evidenceReadiness(report, identity, scenarios) {
    if (!report || report.source !== identity.source || report.fingerprint !== identity.fingerprint)
        return "missing or stale evidence";

    if (hasInvalidEvidenceStructure(report))
        return "invalid evidence";

    if (!hasValidEvaluationVersionMetadata(report))
        return "missing or incompatible version metadata";

    if (report.usage.unknownCalls || report.usage.reservedDollars > 0)
        return "unresolved model usage";

    const liveScenarioReadinessFailure = liveScenarioReadiness(report, scenarios);
    if (liveScenarioReadinessFailure)
        return liveScenarioReadinessFailure;

    const liveRepeatPlanReadinessFailure = liveRepeatPlanReadiness(report, scenarios);
    if (liveRepeatPlanReadinessFailure)
        return liveRepeatPlanReadinessFailure;

    if (!report.config.liveWorkflow)
        return "complete live workflow evidence required";

    return "ready";
}


function hasInvalidEvidenceStructure(report) {
    return !report.config || !Array.isArray(report.results) || !report.usage ||
        !Number.isFinite(report.usage.unknownCalls) || !Number.isFinite(report.usage.reservedDollars) ||
        !Number.isSafeInteger(report.config.repeats ?? 1) || (report.config.repeats ?? 1) < 1 ||
        report.config.repeatScenarios !== undefined && !Array.isArray(report.config.repeatScenarios) ||
        !report.samplePlan?.liveSamples || !Number.isFinite(report.samplePlan.liveSamples.expectedSamples) ||
        !report.samplePlan.liveSamples.repeatCounts || typeof report.samplePlan.liveSamples.repeatCounts !== "object";
}


function hasExpectedSampleNumbers(samples, expected) {
    const numbers = samples.map((sample) => sample.sample).sort((left, right) => left - right);
    return numbers.length === expected && numbers.every((sample, index) => sample === index + 1);
}


function hasCompleteSampleEvidence(sample) {
    return Boolean(
        sample && typeof sample === "object" && sample.status !== "skipped" &&
        Array.isArray(sample.checks) && sample.checks.length > 0 &&
        sample.checks.every((check) => check?.pass === true) && isValidEvaluationAttempts(sample.attempts) &&
        isValidEvaluationFailureMetadata(sample) && isValidEvaluationStageDiagnostics(sample.stageDiagnostics)
    );
}


export function isValidEvaluationAttempts(attempts) {
    if (!attempts || typeof attempts !== "object")
        return false;

    const supportedShapes = [
        ["assistantModelSteps", "generationAttempts", "instrumentedModelStages"],
        ["assistantModelCalls", "editorialModelCalls"],
        ["providerAttempts", "recoveryRetries"],
    ];
    const keys = Object.keys(attempts).sort();
    if (!supportedShapes.some((shape) => JSON.stringify([...shape].sort()) === JSON.stringify(keys)))
        return false;

    return keys.every(
        (key) => attempts[key] === null && key === "assistantModelSteps" ||
        Number.isSafeInteger(attempts[key]) && attempts[key] >= 0
    );
}


export function isValidEvaluationFailureMetadata(sample) {
    const origins = new Set(["none", "simulated", "provider", "unknown"]);
    const failures = new Set(["provider", "network", "invalid_output", "incomplete_stream", "session_expired", "unknown"]);
    return origins.has(sample.failureOrigin) && (sample.failureCategory === null || failures.has(sample.failureCategory)) &&
        (sample.failureOrigin === "none") === (sample.failureCategory === null);
}


export function isValidEvaluationStageDiagnostics(diagnostics) {
    if (!Array.isArray(diagnostics))
        return false;

    const stages = new Set(
        [
            "assistant_step",
            "editorial_generation",
            "action_intent_verification",
            "replacement_verification",
            "request_preparation",
            "assistant_orchestration",
            "tool_execution",
            "output_validation",
            "completion"
        ]
    );
    const outcomes = new Set(["completed", "failed", "cancelled"]);
    const failures = new Set(["provider", "network", "invalid_output", "incomplete_stream", "session_expired", "unknown"]);

    return diagnostics.every(
        (diagnostic) => diagnostic && stages.has(diagnostic.stage) && outcomes.has(diagnostic.outcome) &&
        Number.isFinite(diagnostic.elapsedMs) && diagnostic.elapsedMs >= 0 &&
        (diagnostic.failure === undefined || failures.has(diagnostic.failure)) &&
        Object.keys(diagnostic).every((key) => ["stage", "outcome", "elapsedMs", "failure"].includes(key))
    );
}


function liveScenarioReadiness(report, scenarios) {
    const plannedScenarioIds = Object.keys(report.samplePlan.liveSamples.repeatCounts).sort();
    if (plannedScenarioIds.length !== scenarios.length || plannedScenarioIds.some((id, index) => id !== [...scenarios].sort()[index]))
        return "missing or invalid repeat plan";

    for (const id of scenarios) {
        const samples = report.results.filter((result) => result?.id === id);
        let expected = report.config.repeats ?? 1;
        if (report.config.repeatScenarios?.includes(id))
            expected = Math.max(2, expected);

        if (samples.length !== expected || !hasExpectedSampleNumbers(samples, expected) ||
            samples.some((sample) => !hasCompleteSampleEvidence(sample)))
            return `missing or failed scenario: ${id}`;
    }

    return undefined;
}


function liveRepeatPlanReadiness(report, scenarios) {
    const expectedSamples = scenarios.reduce(
        (total, id) => total + (report.config.repeatScenarios?.includes(id)
            ? Math.max(2, report.config.repeats ?? 1) : report.config.repeats ?? 1),
        0
    );
    if (report.samplePlan.liveSamples.expectedSamples !== expectedSamples || report.results.length !== expectedSamples)
        return "missing or invalid repeat plan";

    for (const id of scenarios) {
        const expected = report.config.repeatScenarios?.includes(id) ? Math.max(2, report.config.repeats ?? 1) : report.config.repeats ?? 1;
        if (report.samplePlan.liveSamples.repeatCounts[id] !== expected)
            return `missing or invalid repeat plan: ${id}`;
    }

    return undefined;
}
