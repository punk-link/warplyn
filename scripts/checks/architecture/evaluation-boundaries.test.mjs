import assert from "node:assert/strict";
import test from "node:test";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { collectPackageSources, evaluationBoundaryViolations } from "./evaluation-boundaries.mjs";


test(
    "development-tooling boundaries cover all source extensions and misplaced suites",
    (context) => {
        const directory = mkdtempSync(join(tmpdir(), "warplyn-boundary-extensions-"));
        context.after(() => rmSync(directory, { recursive: true, force: true }));
        const extensions = ["ts", "tsx", "mts", "cts", "js", "jsx", "mjs", "cjs"];
        const paths = extensions.map((extension) => join(directory, `feature.${extension}`));
        paths.forEach((path) => writeFileSync(path, ""));
        assert.deepEqual(collectPackageSources(directory).sort(), [...paths].sort());
        for (const extension of extensions) {
            assert.equal(evaluationBoundaryViolations(`packages/web/src/feature.${extension}`, 'import "@skladno/ai-evaluation";').length, 1);
            assert.equal(evaluationBoundaryViolations(`packages/web/src/feature.spec.${extension}`, "").length, 1);
        }
    }
);


test(
    "package boundary discovery includes nested renderer TSX sources",
    (context) => {
        const directory = mkdtempSync(join(tmpdir(), "warplyn-package-boundaries-"));
        context.after(() => rmSync(directory, { recursive: true, force: true }));
        mkdirSync(join(directory, "nested"));
        writeFileSync(join(directory, "contract.ts"), "");
        writeFileSync(join(directory, "nested", "view.tsx"), "");
        writeFileSync(join(directory, "nested", "data.json"), "{}");
        assert.deepEqual(collectPackageSources(directory).sort(), [join(directory, "contract.ts"), join(directory, "nested", "view.tsx")].sort());
    }
);


test(
    "evaluations consume declared testing ports rather than server implementations",
    () => {
        const path = "packages/ai-evaluation/src/execution/example.ts";
        assert.deepEqual(evaluationBoundaryViolations(path, 'import { createEditorialEngine } from "@skladno/server/testing/models";'), []);
        for (const specifier of [
            "../../../server/src/local-application.js",
            "@skladno/server/electron",
            "@skladno/server/testing/private",
            "#server/local-application",
        ])
            assert.equal(evaluationBoundaryViolations(path, `import "${specifier}";`).length, 1);
    }
);


test(
    "production rejects evaluation and fixtures including type-only and dynamic imports",
    () => {
        const path = "packages/server/src/feature.ts";
        for (const source of [
            'import type { Fixture } from "../test-support/fixture.js";',
            'export * from "../tests/feature.test-utils.js";',
            'const fixture = import("@skladno/ai-evaluation/assistant/evaluation-scenarios");',
            'export * from "@skladno/server/testing/models";',
        ])
            assert.equal(evaluationBoundaryViolations(path, source).length, 1);

        assert.deepEqual(evaluationBoundaryViolations("packages/server/tests/feature.test.ts", 'import "../test-support/fixture.js";'), []);
        for (const filename of ["feature.test.ts", "feature.test-utils.ts", "feature.test-fixture.ts"])
            assert.equal(evaluationBoundaryViolations(`packages/server/src/${filename}`, "").length, 1);

        for (const workspace of ["web", "shared", "electron", "ai-evaluation"])
            assert.equal(evaluationBoundaryViolations(`packages/${workspace}/src/feature.test.tsx`, "").length, 1);
    }
);
