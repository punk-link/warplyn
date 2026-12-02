const decisionPaths = /packages\/server\/src\/(?:application\/assistant|infrastructure\/(?:editorial|skills))\/|packages\/shared\/src\/assistant\//u;
const executionPaths = /packages\/server\/src\/(?:application\/editorial|infrastructure\/persistence|presentation)\//u;
const presentationPaths = /packages\/web\/src\/.*(?:assistant|Assistant)|packages\/electron\//u;
const sharedPaths = /packages\/(?:shared|server)\//u;
const testPaths = /(?:\.(?:test|spec)\.[cm]?[jt]sx?$|\/test-support\/)/u;
const aiDependency = /(?:^|\/node_modules\/|^node_modules\/)(?:ai|zod|yaml|@ai-sdk\/[^/]+)$/u;


export function changedAiDependencies(before, after) {
    const paths = new Set([...Object.keys(before.packages ?? {}), ...Object.keys(after.packages ?? {})]);
    return [...paths].filter((path) => aiDependency.test(path) &&
        JSON.stringify(before.packages?.[path]) !== JSON.stringify(after.packages?.[path]));
}


export function classifyAssistantImpact(paths, dependencies = [], baselineKnown = true) {
    const matches = [];
    for (const path of paths) {
        if (testPaths.test(path) && !path.includes("assistant-evaluation"))
            continue;

        let category;
        if (decisionPaths.test(path) || path.includes("assistant-evaluation") || path.includes("evaluation-scenarios"))
            category = "decisions";
        else if (presentationPaths.test(path))
            category = "presentation";
        else if (executionPaths.test(path))
            category = "execution";
        else if (sharedPaths.test(path))
            category = "uncertain";

        if (category)
            matches.push({ path, category });
    }

    for (const path of dependencies)
        matches.push({ path, category: "dependencies" });

    if (!baselineKnown)
        matches.push({ path: "comparison", category: "uncertain" });

    const categories = new Set(matches.map((match) => match.category));
    const live = ["decisions", "execution", "dependencies"].some((category) => categories.has(category));
    return { matches, relevant: matches.length > 0, uncertain: categories.has("uncertain"), live,
        checks: { core: matches.length > 0, browser: categories.has("presentation"), desktop: categories.has("presentation") },
        scenarios: live ? ["discover-article", "prepared-translations", "no-tool", "clarify-language", "unavailable-publish",
            "transient-read", "artifact-failure", "selection-context", "explicit-skill", "format-list",
            "permanent-read", "malformed-completion", "cancelled-generation", "stale-revision", "paraphrased-read",
            "ambiguous-improvement", "spanish-response", "russian-response", "format-numbered", "history-reference",
            "selection-proposal", "conflicting-skill"] : [] };
}
