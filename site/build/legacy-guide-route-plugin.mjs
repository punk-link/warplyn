import { readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath, URL } from "node:url";
import { landingLanguages } from "../localization/localize-landing-page.mjs";

const guideRoot = fileURLToPath(new URL("../user-docs/", import.meta.url));
const landingIndexPaths = new Set(
    [
        "index.md",
        ...landingLanguages.filter((language) => language !== "en").map((language) => `${language}/index.md`),
    ]
);


export function legacyGuideRoutePlugin() {
    return {
        name: "legacy-guide-route-redirects",
        apply: "build",
        generateBundle() {
            for (const pagePath of findGuidePages(guideRoot)) {
                if (landingIndexPaths.has(pagePath))
                    continue;

                const markdownExtensionPattern = /\.md$/;
                const legacyPagePath = pagePath.replace(markdownExtensionPattern, ".html");
                const targetPath = `/docs/${legacyPagePath}`;
                this.emitFile(
                    {
                        type: "asset",
                        fileName: legacyPagePath,
                        source: createRedirectPage(pagePath, targetPath),
                    }
                );
            }
        },
    };
}


function findGuidePages(directory, prefix = "") {
    return readdirSync(directory, { withFileTypes: true }).flatMap(
        (entry) => {
            if (entry.isDirectory()) {
                if (entry.name.startsWith("."))
                    return [];

                return findGuidePages(join(directory, entry.name), `${prefix}${entry.name}/`);
            }

            return entry.isFile() && entry.name.endsWith(".md") ? [`${prefix}${entry.name}`] : [];
        }
    );
}


function createRedirectPage(pagePath, targetPath) {
    const language = getPageLanguage(pagePath);
    const escapedTarget = escapeAttribute(targetPath);

    return `<!doctype html>
<html lang="${escapeAttribute(language)}">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta http-equiv="refresh" content="0; url=${escapedTarget}">
    <link rel="canonical" href="https://warplyn.com${escapedTarget}">
    <title>Page moved | Warplyn</title>
</head>
<body>
    <p>This guide page has moved. <a href="${escapedTarget}">Open the current page.</a></p>
</body>
</html>`;
}


function getPageLanguage(pagePath) {
    const firstSegment = pagePath.split("/")[0];
    return landingLanguages.includes(firstSegment) ? firstSegment : "en";
}


function escapeAttribute(value) {
    return value
        .replaceAll("&", "&amp;")
        .replaceAll("\"", "&quot;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;");
}
