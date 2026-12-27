const sourcePattern = /^(?:packages\/[^/]+\/src\/|product-model\/areas\/|site\/user-docs\/|scripts\/|\.github\/workflows\/|README\.md$)/;
const manifestPattern = /^(?:package\.json|packages\/[^/]+\/package\.json)$/;
const textPattern = /\.(?:[cm]?[jt]sx?|json|md|html|css|ya?ml)$/;
const derivedDirectories = new Set(
    [
        "node_modules",
        "dist",
        "out",
        "build",
        "coverage",
        "generated",
        "__generated__",
        "__snapshots__",
        "test-results",
        "playwright-report",
        ".cache",
        ".next",
        ".nuxt",
        ".turbo",
        ".vite",
        ".vitepress"
    ]
);
const testDirectoryPattern = /(?:^|\/)(?:tests|test-support|fixtures)(?:\/|$)/;
const derivedFilePattern = /(?:\.(?:test|spec)\.|\.(?:generated|g)\.[^/]+$|\.min\.(?:[cm]?js|css)$|\.(?:map|log|snap|tsbuildinfo)$)/;
const lockfiles = new Set(
    [
        "package-lock.json",
        "npm-shrinkwrap.json",
        "yarn.lock",
        "pnpm-lock.yaml",
        "bun.lock",
        "bun.lockb",
        "Cargo.lock",
        "poetry.lock",
        "Pipfile.lock",
        "uv.lock",
        "composer.lock",
        "Gemfile.lock",
        "go.sum",
        "packages.lock.json",
        "project.assets.json"
    ]
);
const commitStartPattern = /(?=^[a-f0-9]{40,64} )/m;
const lineBreakPattern = /\r?\n/;


export function isReleaseEvidencePath(path) {
    const normalized = path.replaceAll("\\", "/");
    const segments = normalized.split("/");
    if (lockfiles.has(segments.at(-1)) || segments.some((segment) => derivedDirectories.has(segment)) ||
        testDirectoryPattern.test(normalized) || derivedFilePattern.test(normalized))
        return false;

    return (sourcePattern.test(normalized) || manifestPattern.test(normalized)) && textPattern.test(normalized);
}


export function releaseEvidenceHistory(history) {
    return history.split(commitStartPattern).flatMap(
        (block) => {
            const [header, ...paths] = block.trim().split(lineBreakPattern);
            const eligible = paths.filter(isReleaseEvidencePath);
            return eligible.length ? [`${header}\n\n${eligible.join("\n")}\n`] : [];
        }
    ).join("\n");
}
