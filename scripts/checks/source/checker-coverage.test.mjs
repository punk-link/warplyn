import assert from "node:assert/strict";
import { spawnSync, execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";


const complexityChecker = fileURLToPath(new URL("./complexity-check.mjs", import.meta.url));
const sizeChecker = fileURLToPath(new URL("./function-size-check.mjs", import.meta.url));
const lineChecker = fileURLToPath(new URL("./check-line-length.mjs", import.meta.url));


function fixture(context) {
    const root = mkdtempSync(join(tmpdir(), "warplyn-checker-coverage-"));
    context.after(() => rmSync(root, { recursive: true, force: true }));
    const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8" });
    git("init", "--quiet");
    git("config", "user.name", "Checker test");
    git("config", "user.email", "checker@example.test");
    git("config", "commit.gpgsign", "false");
    writeFileSync(join(root, ".gitignore"), "node_modules/\ndist/\n");
    git("add", ".");
    git("commit", "--quiet", "-m", "Baseline");
    const write = (path, source) => {
        mkdirSync(dirname(join(root, path)), { recursive: true });
        writeFileSync(join(root, path), source);
    };
    const env = { ...process.env, BASE_SHA: "", HEAD_SHA: "" };
    const run = (checker, args = ["--failures-only"]) => spawnSync(process.execPath, [checker, ...args], { cwd: root, encoding: "utf8", env });

    return { root, write, run, git };
}


test(
    "line-length gate covers every source extension for untracked and tracked changes",
    (context) => {
        const { run: runChecker, write, git } = fixture(context);
        const paths = ["js", "jsx", "mjs", "cjs", "ts", "tsx", "mts", "cts"].map((extension) => `tool.${extension}`);
        paths.forEach((path) => write(path, "// " + "x".repeat(161) + "\n"));
        write("dist/generated.mts", "// " + "x".repeat(200) + "\n");
        write("notes.md", "x".repeat(200));
        const run = () => runChecker(lineChecker, []);
        const untracked = run();
        assert.equal(untracked.status, 1, untracked.stdout + untracked.stderr);
        paths.forEach((path) => assert.ok(untracked.stderr.includes(path), untracked.stderr));
        assert.ok(!untracked.stderr.includes("generated.mts"), untracked.stderr);
        git("add", ".");
        git("commit", "--quiet", "-m", "Existing long lines");
        assert.equal(run().status, 0);
        paths.forEach((path) => write(path, "// " + "y".repeat(161) + "\n"));
        const tracked = run();
        assert.equal(tracked.status, 1, tracked.stdout + tracked.stderr);
        paths.forEach((path) => assert.ok(tracked.stderr.includes(path), tracked.stderr));
    }
);


test(
    "both gates reject newly added violations outside the old package allowlist",
    (context) => {
        const { write, run } = fixture(context);
        const statements = Array.from({ length: 26 }, (_, i) => `value += ${i};`).join("\n");
        const branches = Array.from({ length: 16 }, (_, i) => `if (value === ${i}) value++;`).join("\n");
        for (const path of ["eslint-rules/rule.mjs", "e2e/test-support/helper.ts", "site/build/plugin.mts", "root.config.cts"])
            write(path, `export function oversized(value) {\n${statements}\n${branches}\nreturn value;\n}\n`);

        for (const checker of [complexityChecker, sizeChecker]) {
            const result = run(checker);
            assert.equal(result.status, 1, result.stdout + result.stderr);
            for (const path of ["eslint-rules/rule.mjs", "e2e/test-support/helper.ts", "site/build/plugin.mts", "root.config.cts"])
                assert.ok(result.stdout.includes(path), result.stdout);
        }
    }
);


test(
    "test bodies and focused suite files retain their policy while nested helpers stay checked",
    (context) => {
        const { write, run } = fixture(context);
        const branches = Array.from({ length: 16 }, (_, i) => `if (value === ${i}) value++;`).join("\n");
        const body = `test('scenario', () => { let value = 0;\n${branches}\n});\n`;
        write("e2e/browser/scenario.spec.ts", body + "\n".repeat(360));
        write("site/example.test.mjs", body);
        for (const checker of [complexityChecker, sizeChecker]) {
            const result = run(checker);
            assert.equal(result.status, 0, result.stdout + result.stderr);
        }

        const statements = Array.from({ length: 26 }, (_, i) => `value += ${i};`).join("\n");
        write("e2e/browser/scenario.spec.ts", `test('scenario', () => { function helper(value) {\n${branches}\n${statements}\n} });\n`);
        for (const checker of [complexityChecker, sizeChecker]) {
            const result = run(checker);
            assert.equal(result.status, 1, result.stdout + result.stderr);
            assert.ok(result.stdout.includes("helper"), result.stdout);
        }
    }
);


test(
    "file-length checks include site tooling and exclude ignored build outputs",
    (context) => {
        const { write, run } = fixture(context);
        const oversized = "// source line\n".repeat(351);
        write("site/dist/ignored.mjs", oversized);
        const ignored = run(complexityChecker);
        assert.equal(ignored.status, 0, ignored.stdout + ignored.stderr);
        write("site/build/oversized.mjs", oversized);
        const source = run(complexityChecker);
        assert.equal(source.status, 1, source.stdout + source.stderr);
        assert.ok(source.stdout.includes("FAIL site/build/oversized.mjs"), source.stdout);
    }
);


test(
    "complexity retains logical sequence and structural nesting scores at the ceiling",
    (context) => {
        const { write, run } = fixture(context);
        const branches = (count) => Array.from({ length: count }, (_, i) => `if (value === ${i}) value++;`).join("\n");
        for (const [count, expression, expected] of [
            [14, "a && b && c", 0],
            [15, "a && b && c", 1],
            [14, "(a && b) || c", 1],
            [14, "a ?? b ?? c", 0],
        ]) {
            write("root.config.mjs", `function sample(value, a, b, c) {\n${branches(count)}\nreturn ${expression};\n}`);
            const result = run(complexityChecker);
            assert.equal(result.status, expected, result.stdout + result.stderr);
        }

        write("root.config.mjs", "function sample(value) {\n" + "while(value) {\n".repeat(6) + "value--;\n" + "}\n".repeat(6) + "}");
        const nested = run(complexityChecker);
        assert.equal(nested.status, 1, nested.stdout + nested.stderr);
        assert.ok(nested.stdout.includes("sample 21"), nested.stdout);
    }
);
