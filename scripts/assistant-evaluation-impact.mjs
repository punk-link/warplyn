const decisionPaths = /packages\/server\/src\/(?:application\/(?:assistant|skills)|infrastructure\/(?:editorial|skills))\/|packages\/shared\/src\/assistant\//u;
const executionPaths = /packages\/server\/src\/(?:application\/editorial|infrastructure\/persistence|presentation)\//u;
const presentationPaths = /packages\/web\/src\/.*(?:assistant|Assistant)|packages\/electron\//u;
const sharedPaths = /packages\/(?:shared|server)\//u;
const testPaths = /(?:\.(?:test|spec)\.[cm]?[jt]sx?$|\/test-support\/)/u;
const aiDependency = /(?:^|\/node_modules\/|^node_modules\/)(?:ai|zod|yaml|@ai-sdk\/[^/]+)$/u;
const evaluationRuntimePaths = /^(?:scripts\/assistant-evaluation(?:-grading)?\.mjs|assistant-evaluation\.example\.json)$/u;
const evaluationFixturePaths = /^packages\/server\/src\/test-support\/assistant-evaluation\/[^/]+\.ts$/u;


export function changedAiDependencies(before, after) {
    const paths = new Set([...Object.keys(before.packages ?? {}), ...Object.keys(after.packages ?? {})]);
    return [...paths].filter((path) => aiDependency.test(path) &&
        (isRuntimeDependency(before.packages?.[path]) || isRuntimeDependency(after.packages?.[path])) &&
        JSON.stringify(before.packages?.[path]) !== JSON.stringify(after.packages?.[path]));
}


function isRuntimeDependency(entry) {
    return Boolean(entry && entry.dev !== true);
}


function pathCategory(path, presentationOnly) {
    const testFilePattern = /\.(?:test|spec)\.[cm]?[jt]sx?$/u;
    if (evaluationRuntimePaths.test(path) || evaluationFixturePaths.test(path) && !testFilePattern.test(path))
        return "evaluation";

    if (testPaths.test(path))
        return undefined;

    if (presentationOnly.has(path) || presentationPaths.test(path))
        return "presentation";

    if (decisionPaths.test(path))
        return "decisions";

    if (executionPaths.test(path))
        return "execution";

    if (sharedPaths.test(path))
        return "uncertain";

    return undefined;
}


export function classifyAssistantImpact(paths, dependencies = [], baselineKnown = true, presentationOnlyPaths = []) {
    const presentationOnly = new Set(presentationOnlyPaths);
    const matches = paths.map((path) => ({ path, category: pathCategory(path, presentationOnly) })).filter((match) => match.category);

    for (const path of dependencies)
        matches.push({ path, category: "dependencies" });

    if (!baselineKnown)
        matches.push({ path: "comparison", category: "uncertain" });

    const categories = new Set(matches.map((match) => match.category));
    const live = ["decisions", "execution", "dependencies", "evaluation"].some((category) => categories.has(category));
    return { matches, relevant: matches.length > 0, uncertain: categories.has("uncertain"), live,
        checks: { core: matches.length > 0, browser: categories.has("presentation"), desktop: categories.has("presentation") },
        scenarios: live ? ["discover-article", "prepared-translations", "no-tool", "clarify-language", "unavailable-publish", "typography-handoff",
            "transient-read", "artifact-failure", "selection-context", "explicit-skill", "format-list",
            "permanent-read", "malformed-completion", "cancelled-generation", "stale-revision", "paraphrased-read",
            "ambiguous-improvement", "spanish-response", "russian-response", "format-numbered", "history-reference",
            "selection-proposal", "conflicting-skill"] : [] };
}
