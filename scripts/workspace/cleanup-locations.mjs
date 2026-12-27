import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";


export function cleanupLocations(root) {
    const directories = [
        ".e2e-data",
        ".tmp",
        "test-results",
        "playwright-report",
        "coverage",
        ".codex/outputs",
        ".codex/typography-ui-dictionary-trace",
        ".impeccable/shots",
        "site/dist",
        "site/user-docs/.vitepress/dist",
        "site/user-docs/.vitepress/cache",
        "site/user-docs/.vitepress/.temp",
        "site/public/docs",
        ".assistant-evaluations/promptfoo",
        ".assistant-evaluations/promptfoo-demo",
    ];
    const packages = join(root, "packages");
    if (existsSync(packages))
        for (const entry of readdirSync(packages, { withFileTypes: true }).filter((entry) => entry.isDirectory())) {
            for (const output of ["dist", "dist-tests", "dist-test-support", "out"])
                directories.push(`packages/${entry.name}/${output}`);
        }

    const agentArtifactPattern = /^[^/]+\.(?:log|png|jpe?g|webp)$/u;
    const buildMetadataPattern = /^[^/]+\/[^/]+\.tsbuildinfo$/u;

    return [
        ...directories.map((path) => ({ path })),
        { path: "site/tokens.css" },
        { path: "site/warplyn.svg" },
        { path: "site/user-docs/public/warplyn.svg" },
        { path: ".impeccable/hook.cache.json" },
        { path: ".codex", accepts: (path) => agentArtifactPattern.test(path) },
        { path: "packages", accepts: (path) => buildMetadataPattern.test(path) },
        { path: ".assistant-evaluations", accepts: isEvaluationOutput },
    ];
}


function isEvaluationOutput(path) {
    const evaluationReportPattern = /^(?:(?:offline-)?\d{4}-\d{2}-\d{2}T[^/]+\.json|latest(?:-offline|-targeted)?\.json)$/u;
    const renderedReportPattern = /^[^/]+\.(?:html|png)$/u;
    return evaluationReportPattern.test(path) || renderedReportPattern.test(path);
}
