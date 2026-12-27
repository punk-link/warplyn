import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import test from "node:test";
import { cleanWorkspace } from "./clean-workspace.mjs";


function repository(context) {
    const root = mkdtempSync(join(tmpdir(), "warplyn-clean-"));
    context.after(() => rmSync(root, { recursive: true, force: true }));
    execFileSync("git", ["init", "--quiet"], { cwd: root });
    const write = (path, value = "fixture") => {
        const target = join(root, path);
        mkdirSync(dirname(target), { recursive: true });
        writeFileSync(target, value);
    };
    const run = (dryRun = false) => cleanWorkspace({ root, dryRun, log: () => undefined });

    return { root, write, run };
}


test(
    "dry run leaves artifacts intact; cleanup removes outputs and is idempotent",
    (context) => {
        const { root, write, run } = repository(context);
        const outputs = [
            ".e2e-data/skladno.sqlite",
            ".tmp/check.log",
            "test-results/trace.zip",
            ".codex/check.log",
            ".impeccable/shots/docs-audit/review.png",
            "packages/server/dist/index.js",
            "packages/web/dist-tests/test.js",
            "packages/server/tsconfig.tsbuildinfo",
            "site/dist/index.html",
            "site/user-docs/.vitepress/.temp/app.js",
            "site/tokens.css",
            ".assistant-evaluations/latest-offline.json",
            ".assistant-evaluations/offline-2026-12-26T12-00-40.json",
            ".assistant-evaluations/promptfoo/report.db",
        ];
        for (const path of outputs)
            write(path);

        assert.equal(run(true).files, outputs.length);
        for (const path of outputs)
            assert.ok(existsSync(join(root, path)));

        assert.equal(run().files, outputs.length);
        for (const path of outputs)
            assert.ok(!existsSync(join(root, path)));

        assert.equal(run().files, 0);
    }
);


test(
    "preserves tracked assets, settings, budgets, dependencies, application data and Git metadata",
    (context) => {
        const { root, write, run } = repository(context);
        const preserved = [
            "site/dist/tracked.html",
            ".assistant-evaluations/budget-2026-12-26.json",
            ".assistant-evaluations/custom-config.json",
            ".assistant-evaluations/review-2026-12-26.md",
            ".assistant-evaluations/routing-targeted.json",
            ".assistant-evaluations/unknown.json",
            "node_modules/dependency/index.js",
            ".tmp/node_modules/dependency/index.js",
            ".codex/skills/example/SKILL.md",
            "artifacts/doc-copy-review/review.png",
            ".impeccable/config.json",
            "packages/server/data/articles.sqlite",
            ".env.local",
            ".git/scratch.log",
        ];
        for (const path of preserved)
            write(path);

        execFileSync("git", ["add", "--force", "site/dist/tracked.html"], { cwd: root });
        write("site/dist/disposable.html");
        assert.equal(run().files, 1);
        for (const path of preserved)
            assert.equal(readFileSync(join(root, path), "utf8"), "fixture");

        assert.ok(existsSync(join(root, ".git/index")));
    }
);


test(
    "does not follow linked cleanup roots, linked ancestors or nested junctions",
    (context) => {
        const { root, write, run } = repository(context);
        const outside = mkdtempSync(join(tmpdir(), "warplyn-clean-outside-"));
        context.after(() => rmSync(outside, { recursive: true, force: true }));
        writeFileSync(join(outside, "keep.txt"), "outside");
        mkdirSync(join(outside, "dist"));
        writeFileSync(join(outside, "dist/keep.txt"), "outside");
        symlinkSync(outside, join(root, ".e2e-data"), "junction");
        symlinkSync(outside, join(root, "site"), "junction");
        write(".tmp/disposable.log");
        symlinkSync(outside, join(root, ".tmp/linked"), "junction");
        assert.equal(run().files, 1);
        assert.equal(readFileSync(join(outside, "keep.txt"), "utf8"), "outside");
        assert.equal(readFileSync(join(outside, "dist/keep.txt"), "utf8"), "outside");
        assert.ok(existsSync(join(root, ".tmp/linked")));
    }
);


test(
    "rejects a nested workspace rather than cleaning against the wrong Git root",
    (context) => {
        const { root, write } = repository(context);
        write("nested/.tmp/check.log");
        const repositoryRootPattern = /repository root/u;
        assert.throws(() => cleanWorkspace({ root: join(root, "nested"), log: () => undefined }), repositoryRootPattern);
        assert.ok(existsSync(join(root, "nested/.tmp/check.log")));
    }
);
