import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync, rmSync, renameSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { analyzeFunctionSizes } from "./function-size.mjs";


const checker = fileURLToPath(new URL("./function-size-check.mjs", import.meta.url));


function largeFunction(name, count = 64) {
    const declarations = Array.from({ length: count }, (_, index) => `const value${index} = ${index};`).join("\n");
    return `export function ${name}() {\n${declarations}\nreturn value0;\n}\n`;
}


function repository(t, source) {
    const cwd = mkdtempSync(join(tmpdir(), "warplyn-function-size-"));
    t.after(() => rmSync(cwd, { recursive: true, force: true }));
    const git = (...args) => execFileSync("git", args, { cwd, stdio: "pipe" });
    git("init", "--initial-branch=main");
    git("config", "user.name", "Size test");
    git("config", "user.email", "size@example.test");
    git("config", "commit.gpgsign", "false");
    const directory = join(cwd, "packages/server/src");
    mkdirSync(directory, { recursive: true });
    const path = join(directory, "example.ts");
    writeFileSync(path, source);
    git("add", ".");
    git("commit", "-m", "Baseline");
    const check = () => spawnSync(
        process.execPath,
        [checker, "--failures-only"],
        {
            cwd,
            encoding: "utf8",
            env: { ...process.env, BASE_SHA: "", HEAD_SHA: "" },
        }
    );

    return { cwd, path, directory, check };
}


test(
    "function size ignores trivia and measures nested callbacks independently",
    () => {
        const text = "function outer() {\n// comment\n\nconst callback = () => {\nlet value = 0;\nvalue++;\nreturn value;\n};\nreturn callback();\n}";
        const [outer, callback] = analyzeFunctionSizes("sample.ts", text);
        assert.equal(outer.statements, 2);
        assert.equal(callback.statements, 3);
        assert.equal(outer.lines, 5);
        assert.equal(callback.lines, 5);
        assert.deepEqual(analyzeFunctionSizes("sample.ts", text.replaceAll("\n", "\r\n")), [outer, callback]);
    }
);


test(
    "direct test bodies are excluded while helpers and their nested callbacks are checked",
    () => {
        const text = `test("scenario", () => {\n${largeFunction("helper")}\nitems.map(() => { return 1; });\n});`;
        const sizes = analyzeFunctionSizes("sample.test.ts", text);
        assert.equal(sizes.length, 2);
        assert.equal(sizes.find(({ name }) => name.includes("helper#")).statements, 65);
        assert.equal(sizes.find(({ name }) => name.includes("items.map")).statements, 1);
    }
);


test(
    "new large straight-line functions fail even with no branches, including untracked helpers",
    (t) => {
        const repo = repository(t, "export const baseline = true;\n");
        writeFileSync(join(repo.directory, "new-helper.ts"), largeFunction("newHelper"));
        const result = repo.check();
        assert.equal(result.status, 1, result.stderr);
        assert.ok(result.stdout.includes("FAIL packages/server/src/new-helper.ts"));
    }
);


test(
    "line and statement ceilings are independently inclusive at 60 and 25",
    (t) => {
        const repo = repository(t, "export const baseline = true;\n");
        const arrayFunction = (count) => `function data() { return [\n${Array.from({ length: count }, () => "1,").join("\n")}]; }`;
        writeFileSync(repo.path, arrayFunction(59));
        assert.equal(analyzeFunctionSizes(repo.path, arrayFunction(59))[0].lines, 60);
        assert.equal(repo.check().status, 0);
        writeFileSync(repo.path, arrayFunction(60));
        assert.equal(repo.check().status, 1);
        const straightLine = (count) => largeFunction("straightLine", count).replaceAll("\n", " ");
        writeFileSync(repo.path, straightLine(24));
        assert.equal(analyzeFunctionSizes(repo.path, straightLine(24))[0].statements, 25);
        assert.equal(repo.check().status, 0);
        writeFileSync(repo.path, straightLine(25));
        assert.equal(repo.check().status, 1);
    }
);


test(
    "returned callbacks cannot collide with the enclosing function baseline",
    (t) => {
        const source = largeFunction("existing").replace("return value0;", "return () => value0;");
        const repo = repository(t, source);
        assert.equal(repo.check().status, 0);
        const callback = `() => { ${Array.from({ length: 32 }, (_, index) => `const nested${index} = ${index};`).join(" ")} return value0; }`;
        writeFileSync(repo.path, source.replace("() => value0", callback));
        assert.equal(repo.check().status, 1);
    }
);


test(
    "legacy size debt survives unchanged moves but cannot grow or be copied into a new oversized function",
    (t) => {
        const repo = repository(t, largeFunction("existing"));
        assert.equal(repo.check().status, 0);
        const moved = join(repo.directory, "moved.ts");
        renameSync(repo.path, moved);
        assert.equal(repo.check().status, 0);
        writeFileSync(moved, largeFunction("existing", 65));
        assert.equal(repo.check().status, 1);
        writeFileSync(moved, largeFunction("existing").replace("return value0;", "function nested() { return 1; } return value0;"));
        assert.equal(repo.check().status, 1);
        writeFileSync(moved, largeFunction("existing"));
        writeFileSync(repo.path, largeFunction("existing"));
        assert.equal(repo.check().status, 1);
    }
);
