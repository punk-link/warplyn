import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import test from "node:test";
import { repositorySourceFiles } from "./repository-source-files.mjs";


test(
    "source scope covers tooling, site, E2E, test helpers, root configs and future packages",
    (context) => {
        const root = mkdtempSync(join(tmpdir(), "warplyn-source-scope-"));
        context.after(() => rmSync(root, { recursive: true, force: true }));
        const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8" });
        const write = (path, content = "export const value = 1;\n") => {
            mkdirSync(dirname(join(root, path)), { recursive: true });
            writeFileSync(join(root, path), content);
        };
        git("init", "--quiet");
        git("config", "user.name", "Source scope test");
        git("config", "user.email", "scope@example.test");
        git("config", "commit.gpgsign", "false");
        write(".gitignore", "node_modules/\ndist/\n.tmp/\nsite/user-docs/.vitepress/.temp/\n");
        const sources = [
            "eslint-rules/rule.mjs",
            "e2e/test-support/helper.ts",
            "site/build/plugin.mts",
            "scripts/build/helper.cjs",
            "root.config.cts",
            "packages/future/src/index.ts",
            "site/user-docs/.vitepress/theme/index.ts",
            "site/example.test.ts",
        ];
        sources.forEach((path) => write(path));
        for (const path of [
            "node_modules/dependency/index.js",
            "site/dist/output.js",
            ".tmp/probe.ts",
            "site/public/image.svg",
            "site/user-docs/.vitepress/.temp/app.js"
        ])
            write(path);

        git("add", ".");
        git("commit", "--quiet", "-m", "Source baseline");
        assert.deepEqual(repositorySourceFiles({ root }).sort(), [...sources].sort());
        assert.deepEqual(repositorySourceFiles({ root, revision: "HEAD" }).sort(), [...sources].sort());
        write("new-tool.mjs");
        rmSync(join(root, sources[0]));
        assert.deepEqual(repositorySourceFiles({ root }).sort(), [...sources.slice(1), "new-tool.mjs"].sort());
        assert.deepEqual(repositorySourceFiles({ root, revision: "HEAD" }).sort(), [...sources].sort());
    }
);
