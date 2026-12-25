import assert from "node:assert/strict";
import test from "node:test";
import { evaluationBoundaryViolations } from "./evaluation-boundaries.mjs";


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
    }
);
