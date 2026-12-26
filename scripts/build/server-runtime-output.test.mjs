import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { serverRuntimeOutputViolations } from "./server-runtime-output.mjs";


test(
    "production output rejects emitted tests, fixture helpers and evaluation folders",
    (t) => {
        const directory = mkdtempSync(join(tmpdir(), "warplyn-runtime-output-"));
        t.after(() => rmSync(directory, { recursive: true, force: true }));
        writeFileSync(join(directory, "electron.js"), "export {};\n");
        assert.deepEqual(serverRuntimeOutputViolations(directory), []);
        writeFileSync(join(directory, "fixture.test-utils.js"), "export {};\n");
        writeFileSync(join(directory, "example.test.d.ts"), "export {};\n");
        writeFileSync(join(directory, "source.test.ts"), "export {};\n");
        mkdirSync(join(directory, "test-support"));
        mkdirSync(join(directory, "ai-evaluation"));
        assert.deepEqual(
            serverRuntimeOutputViolations(directory).sort(),
            [
                "ai-evaluation", "example.test.d.ts", "fixture.test-utils.js", "source.test.ts", "test-support",
            ]
        );
    }
);
