import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import test from "node:test";
import { isReleaseEvidencePath, releaseEvidenceHistory } from "./release-notes-evidence-policy.mjs";
import { collectReleaseContext } from "./release-notes-context.mjs";
import { git, resolveCommit } from "./release-notes-range.mjs";


// Product scenarios: application.release-summary-evidence
const noise = [
    "package-lock.json",
    "packages/web/package-lock.json",
    "packages/server/npm-shrinkwrap.json",
    "pnpm-lock.yaml",
    "yarn.lock",
    "packages/web/src/pnpm-lock.yaml",
    "packages/web/src/packages.lock.json",
    "packages/web/src/project.assets.json",
    "packages/web/src/generated/client.ts",
    "packages/shared/src/__generated__/types.ts",
    "packages/web/src/messages.generated.ts",
    "packages/web/src/worker.min.js",
    "packages/web/src/worker.js.map",
    "packages/server/src/dist/index.js",
    "packages/server/src/out/index.js",
    "packages/web/src/build/chunk.js",
    "packages/web/src/coverage/report.json",
    "packages/web/src/.cache/state.json",
    "packages/web/src/test-results/state.json",
    "packages/web/src/playwright-report/state.json",
    "packages/web/src/node_modules/library/index.js",
    "packages/web/src/__snapshots__/view.snap",
    "site/user-docs/.vitepress/cache/state.json",
    "site/user-docs/report.log",
    "packages/web/tsconfig.tsbuildinfo",
    "docs/development/product/application-inventory.md",
    "packages/web/src/feature.test.ts",
    "packages/web/tests/setup.ts",
    "packages/shared/tests/fixtures/data.json",
    "packages/server/src/fixtures/data.json",
    ".env",
    "README.generated.md"
];
const meaningful = [
    "package.json",
    "packages/web/package.json",
    "packages/electron/src/infrastructure/config.ts",
    "packages/server/src/infrastructure/configuration/config.ts",
    "packages/web/src/cache/index.ts",
    "packages/web/src/thread-lock.ts",
    "packages/web/src/global.d.ts",
    "packages/web/src/i18n/locales/es/messages.ts",
    "product-model/areas/application.json",
    "site/user-docs/getting-started.md",
    "scripts/desktop/make-appimage.mjs",
    ".github/workflows/electron-windows.yml",
    "README.md"
];


test(
    "release evidence excludes derived and system artifacts while preserving authored behavior and configuration",
    () => {
        for (const path of noise)
            assert.equal(isReleaseEvidencePath(path), false, path);

        for (const path of meaningful)
            assert.equal(isReleaseEvidencePath(path), true, path);

        assert.equal(isReleaseEvidencePath("packages\\web\\src\\generated\\client.ts"), false);
        assert.equal(isReleaseEvidencePath("packages\\server\\src\\configuration.ts"), true);
    }
);


test(
    "commit history removes excluded paths and commits containing only excluded files",
    () => {
        const ignored = "a".repeat(40);
        const mixed = "b".repeat(40);
        const history = `${ignored} Dependency resolution\n\npackage-lock.json\n\n${mixed} Runtime change\n\n` +
        "packages/web/src/feature.ts\npackages/web/src/generated/client.ts\npackage-lock.json\n";
        const result = releaseEvidenceHistory(history);
        assert(!result.includes(ignored) && !result.includes("package-lock.json") && !result.includes("generated/client.ts"));
        assert(result.includes(mixed) && result.includes("packages/web/src/feature.ts"));
    }
);


function write(cwd, path, content) {
    const target = join(cwd, path);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, content);
}


function commit(cwd, message) {
    git(["add", "."], cwd);
    git(["commit", "-m", message], cwd);
    return resolveCommit("HEAD", cwd);
}


test(
    "one exclusion policy covers committed, pending, untracked, history, and provider-bound evidence",
    (t) => {
        const cwd = mkdtempSync(join(tmpdir(), "warplyn-evidence-policy-test-"));
        t.after(() => rmSync(cwd, { recursive: true, force: true }));
        git(["init", "--initial-branch=main"], cwd);
        git(["config", "user.name", "Release test"], cwd);
        git(["config", "user.email", "release@example.test"], cwd);
        git(["config", "commit.gpgsign", "false"], cwd);
        const relevant = "packages/server/src/infrastructure/configuration/config.ts";
        const generated = "packages/web/src/generated/client.ts";
        for (const path of [relevant, generated, "package-lock.json"])
            write(cwd, path, "baseline");

        const previousCommit = commit(cwd, "Baseline");
        write(cwd, relevant, "export const enabled = true;");
        write(cwd, generated, "EXCLUDED_COMMITTED_CONTENT");
        write(cwd, "package-lock.json", "EXCLUDED_LOCK_CONTENT");
        const sourceCommit = commit(cwd, "Runtime change");
        const record = { previousCommit, sourceCommit, previousTag: "v1.0.0", version: "1.0.1" };
        write(cwd, relevant, "export const enabled = 2;");
        write(cwd, generated, "EXCLUDED_PENDING_CONTENT");
        write(cwd, "packages/web/src/other.generated.ts", "EXCLUDED_UNTRACKED_CONTENT");
        write(cwd, "packages/web/src/.cache/state.json", "EXCLUDED_CACHE_CONTENT");
        write(cwd, "packages/web/src/new-feature.ts", "export const newFeature = true;");
        for (const workingTree of [false, true]) {
            const { context } = collectReleaseContext(record, { cwd, workingTree });
            const serialized = JSON.stringify(context);
            assert(!serialized.includes("EXCLUDED_") && !serialized.includes("package-lock.json") && !serialized.includes("generated/client.ts"));
            assert(context.changes.some((change) => change.path === relevant));
            if (workingTree) {
                assert(context.changes.some((change) => change.path.endsWith("/new-feature.ts")));
                assert(context.changes.find((change) => change.path === relevant).uncommittedPatch.includes("enabled = 2"));
            }
        }
    }
);
