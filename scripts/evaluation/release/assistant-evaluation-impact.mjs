const decisionPaths = /packages\/server\/src\/(?:application\/(?:assistant|skills)|infrastructure\/(?:editorial|skills))\/|packages\/shared\/src\/assistant\//u;
const executionPaths = /packages\/server\/src\/(?:application\/editorial|infrastructure\/persistence|presentation)\//u;
const presentationPaths = /packages\/web\/src\/.*(?:assistant|Assistant)|packages\/electron\//u;
const sharedPaths = /packages\/(?:shared|server)\//u;
const testPaths = /(?:\.(?:test|spec)\.[cm]?[jt]sx?$|\/(?:tests|test-support)\/)/u;
const aiDependency = /(?:^|\/node_modules\/|^node_modules\/)(?:ai|zod|yaml|@ai-sdk\/[^/]+)$/u;
const evaluationRuntimePaths = /^(?:scripts\/(?:evaluation\/live\/)?assistant-evaluation(?:-grading|-live-provider)?\.mjs|assistant-evaluation\.example\.json)$/u;
const evaluationWorkspacePaths = /^packages\/ai-evaluation\/(?:src\/.+\.ts|(?:package|tsconfig)\.json)$/u;
const evaluationFixturePaths =
    /^packages\/server\/(?:src\/test-support\/assistant-evaluation\/|test-support\/evaluation-api\/).+\.ts$/u;
const evaluationPersistencePaths =
    /^packages\/server\/test-support\/(?:create-test-persistence|test-persistence|model-call-fixture-normalization)\.ts$/u;
export const evaluationSuiteMapVersion = "1.0.0";

const suites = ["assistant", "editorial", "reliability", "integrated"];

const instructionInfrastructurePath = /packages\/server\/src\/infrastructure\/instructions\//u;
const instructionApplicationPath = /packages\/server\/src\/application\/(?:assistant|skills)\/.*(?:instruction|prompt)/u;
const instructionSkillCatalogPath =
    /packages\/server\/src\/application\/skills\/(?:(?:catalog\/)?assistant-skill-catalog|(?:packages\/)?skill-package-parser)/u;
const instructionPaths = [
    instructionInfrastructurePath,
    instructionApplicationPath,
    instructionSkillCatalogPath,
];
const toolPaths = /packages\/server\/src\/application\/(?:assistant\/capabilities|capabilities)\/|packages\/shared\/src\/assistant\//u;
const runtimePaths = /packages\/server\/src\/(?:application\/model-execution|infrastructure\/model-execution|infrastructure\/(?:assistant|editorial)\/)/u;
const assistantWorkflowPaths = /packages\/server\/src\/application\/assistant\//u;
const editorialWorkflowPaths = /packages\/server\/src\/(?:application\/editorial|infrastructure\/editorial)\//u;
const skillWorkflowPaths = /packages\/server\/src\/application\/skills\//u;
const testFilePath = /\.(?:test|spec)\.[cm]?[jt]sx?$/u;


function isInstructionPath(path) {
    return instructionPaths.some((pattern) => pattern.test(path));
}


export function changedAiDependencies(before, after) {
    const paths = new Set([...Object.keys(before.packages ?? {}), ...Object.keys(after.packages ?? {})]);
    return [...paths].filter(
        (path) => aiDependency.test(path) &&
        (isRuntimeDependency(before.packages?.[path]) || isRuntimeDependency(after.packages?.[path])) &&
        JSON.stringify(before.packages?.[path]) !== JSON.stringify(after.packages?.[path])
    );
}


function isRuntimeDependency(entry) {
    return Boolean(entry && entry.dev !== true);
}


function pathCategory(path, presentationOnly) {
    if (isEvaluationRuntimePath(path))
        return "evaluation";

    if (testPaths.test(path))
        return undefined;

    if (isPresentationPath(path, presentationOnly))
        return "presentation";

    if (isInstructionPath(path) || toolPaths.test(path))
        return "decisions";

    if (runtimePaths.test(path))
        return "execution";

    if (decisionPaths.test(path))
        return "decisions";

    if (executionPaths.test(path))
        return "execution";

    if (sharedPaths.test(path))
        return "uncertain";

    return undefined;
}


function isPresentationPath(path, presentationOnly) {
    return presentationOnly.has(path) || presentationPaths.test(path);
}


function isEvaluationRuntimePath(path) {
    const evaluationSource = evaluationWorkspacePaths.test(path) || evaluationFixturePaths.test(path) || evaluationPersistencePaths.test(path);
    return evaluationRuntimePaths.test(path) || evaluationSource && !testFilePath.test(path);
}


function suitesForPath(path, category) {
    if (["dependencies", "evaluation", "uncertain"].includes(category))
        return suites;

    if (category === "presentation")
        return [];

    if (isInstructionPath(path))
        return ["assistant", "editorial", "integrated"];

    if (toolPaths.test(path))
        return ["assistant", "integrated"];

    if (runtimePaths.test(path))
        return suites;

    if (assistantWorkflowPaths.test(path))
        return ["assistant", "integrated"];

    if (editorialWorkflowPaths.test(path))
        return ["editorial", "integrated"];

    if (skillWorkflowPaths.test(path))
        return ["assistant", "integrated"];

    return suites;
}


function changeType(path, category) {
    if (category === "dependencies")
        return "runtime";

    if (category === "evaluation")
        return "evaluation";

    if (category === "presentation")
        return "presentation";

    if (category === "uncertain")
        return "uncertain";

    if (isInstructionPath(path))
        return "instruction";

    if (toolPaths.test(path))
        return "tool";

    if (runtimePaths.test(path))
        return "runtime";

    if (assistantWorkflowPaths.test(path) || editorialWorkflowPaths.test(path) || skillWorkflowPaths.test(path))
        return "workflow";

    return "uncertain";
}


export function classifyAssistantImpact(paths, dependencies = [], baselineKnown = true, presentationOnlyPaths = []) {
    const presentationOnly = new Set(presentationOnlyPaths);
    const matches = paths.map((path) => ({ path, category: pathCategory(path, presentationOnly) }))
        .filter((match) => match.category)
        .map((match) => ({ ...match, changeType: changeType(match.path, match.category), suites: suitesForPath(match.path, match.category) }));

    for (const path of dependencies)
        matches.push({ path, category: "dependencies", changeType: "runtime", suites: suitesForPath(path, "dependencies") });

    if (!baselineKnown)
        matches.push({ path: "comparison", category: "uncertain", changeType: "uncertain", suites });

    return summarizeImpact(matches);
}


export function summarizeImpact(matches) {
    const categories = new Set(matches.map((match) => match.category));
    const live = ["decisions", "execution", "dependencies", "evaluation", "cross-cutting"].some((category) => categories.has(category));
    const selectedSuites = [...new Set(matches.flatMap((match) => match.suites))];

    return {
        matches,
        relevant: matches.length > 0,
        uncertain: categories.has("uncertain"),
        live,
        suiteMapVersion: evaluationSuiteMapVersion,
        suites: selectedSuites,
        checks: { core: matches.length > 0, browser: categories.has("presentation"), desktop: categories.has("presentation") },
        scenarios: live ? liveEvaluationScenarios() : []
    };
}


function liveEvaluationScenarios() {
    return [
        "discover-article",
        "prepared-translations",
        "no-tool",
        "clarify-language",
        "unavailable-publish",
        "typography-handoff",
        "transient-read",
        "artifact-failure",
        "selection-context",
        "explicit-skill",
        "format-list",
        "permanent-read",
        "malformed-completion",
        "cancelled-generation",
        "stale-revision",
        "paraphrased-read",
        "ambiguous-improvement",
        "spanish-response",
        "russian-response",
        "format-numbered",
        "history-reference",
        "selection-proposal",
        "conflicting-skill"
    ];
}
