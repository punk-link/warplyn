import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import test from "node:test";

import { checkModelCallInventory, findModelCallSites, collectProductionServerSources } from "./model-call-inventory.mjs";


test(
    "model-call discovery and parsing include all source extensions",
    (context) => {
        const root = mkdtempSync(join(tmpdir(), "warplyn-model-extensions-"));
        context.after(() => rmSync(root, { recursive: true, force: true }));
        const paths = ["ts", "tsx", "mts", "cts", "js", "jsx", "mjs", "cjs"].map(
            (extension) => `packages/server/src/infrastructure/editorial/adapters/runner.${extension}`
        );
        for (const path of paths) {
            mkdirSync(dirname(join(root, path)), { recursive: true });
            const jsx = path.endsWith("jsx") || path.endsWith("tsx") ? "const view = <span />;" : "";
            writeFileSync(join(root, path), `import { generateText } from "ai"; export function run() { ${jsx} return generateText({}); }`);
        }

        assert.deepEqual(collectProductionServerSources(root), [...paths].sort());
        const sites = findModelCallSites(paths, root);
        assert.equal(sites.length, paths.length);
        paths.forEach((path) => assert.ok(sites.includes(`${path}#run:generateText[1]`), sites.join("\n")));
    }
);


test(
    "model call inventory detects an aliased invocation and a newly imported provider package",
    () => {
        const root = mkdtempSync(join(tmpdir(), "warplyn-model-call-inventory-"));
        try {
            const sourcePath = "packages/server/src/infrastructure/editorial/adapters/model-runner.ts";
            const source = [
                'import { streamText as route } from "ai";',
                'import { createProvider } from "@ai-sdk/new-provider";',
                "export function run(model: unknown) {",
                "    createProvider();",
                "    return route({ model, prompt: \"Synthetic request\" });",
                "}",
            ].join("\n");
            const filePath = join(root, sourcePath);
            mkdirSync(dirname(filePath), { recursive: true });
            writeFileSync(filePath, source);
            const inventory = [
                "<!-- model-call-packages:start -->",
                "`ai`",
                "<!-- model-call-packages:end -->",
                "<!-- model-call-sites:start -->",
                "<!-- model-call-sites:end -->",
                "<!-- model-call-fixtures:start -->",
                "<!-- model-call-fixtures:end -->",
            ].join("\n");

            const errors = checkModelCallInventory({ sourcePaths: [sourcePath], inventory, root, fixtureSnapshot: {} });
            assert.ok(errors.some((error) => error.includes("Unregistered model call site:")));
            assert.ok(errors.some((error) => error.includes("Unregistered model adapter package: @ai-sdk/new-provider")));
        } finally {
            rmSync(root, { recursive: true, force: true });
        }
    }
);


test(
    "model call inventory detects dynamic imports, CommonJS loads, and low-level model calls",
    () => {
        const root = mkdtempSync(join(tmpdir(), "warplyn-model-call-inventory-"));
        try {
            const sourcePath = "packages/server/src/infrastructure/editorial/engines/model-runner.ts";
            const source = [
                'const ai = await import("ai");',
                'const { doGenerate: run } = require("ai");',
                'const { createProvider } = require("@new-provider/runtime");',
                "export async function runModel(model: unknown) {",
                "    createProvider();",
                "    await ai.generateObject({ model });",
                "    return run({ model });",
                "}",
            ].join("\n");
            const filePath = join(root, sourcePath);
            mkdirSync(dirname(filePath), { recursive: true });
            writeFileSync(filePath, source);
            const inventory = [
                "<!-- model-call-packages:start -->",
                "`ai`",
                "<!-- model-call-packages:end -->",
                "<!-- model-call-sites:start -->",
                "<!-- model-call-sites:end -->",
                "<!-- model-call-fixtures:start -->",
                "<!-- model-call-fixtures:end -->",
            ].join("\n");

            const errors = checkModelCallInventory({ sourcePaths: [sourcePath], inventory, root, fixtureSnapshot: {} });
            assert.equal(errors.filter((error) => error.includes("Unregistered model call site:")).length, 2);
            assert.ok(errors.some((error) => error.includes("Unregistered model adapter package: @new-provider/runtime")));
        } finally {
            rmSync(root, { recursive: true, force: true });
        }
    }
);


test(
    "model call inventory detects ToolLoopAgent methods and direct low-level model invocations",
    () => {
        const root = mkdtempSync(join(tmpdir(), "warplyn-model-call-inventory-"));
        try {
            const sourcePath = "packages/server/src/infrastructure/editorial/adapters/model-runner.ts";
            const source = [
                'import { generateText, ToolLoopAgent } from "ai";',
                "export function run(model: unknown) {",
                "    const agent = new ToolLoopAgent({ model });",
                '    agent.generate({ prompt: "Synthetic request" });',
                '    agent.stream({ prompt: "Synthetic request" });',
                '    model.doGenerate({ prompt: "Synthetic request" });',
                '    model.doStream({ prompt: "Synthetic request" });',
                '    return generateText({ model, prompt: "Synthetic request" });',
                "}",
            ].join("\n");
            const filePath = join(root, sourcePath);
            mkdirSync(dirname(filePath), { recursive: true });
            writeFileSync(filePath, source);
            const sites = findModelCallSites([sourcePath], root);

            assert.deepEqual(
                sites,
                [
                    `${sourcePath}#run:ToolLoopAgent.generate[1]`,
                    `${sourcePath}#run:ToolLoopAgent.stream[1]`,
                    `${sourcePath}#run:doGenerate[1]`,
                    `${sourcePath}#run:doStream[1]`,
                    `${sourcePath}#run:generateText[1]`,
                ]
            );
        } finally {
            rmSync(root, { recursive: true, force: true });
        }
    }
);


test(
    "every model invocation site needs a captured instruction fixture",
    () => {
        const root = mkdtempSync(join(tmpdir(), "warplyn-model-call-inventory-"));
        try {
            const sourcePath = "packages/server/src/infrastructure/editorial/adapters/model-runner.ts";
            const source = [
                'import { generateText } from "ai";',
                "export function run(model: unknown) {",
                '    return generateText({ model, prompt: "Synthetic request" });',
                "}",
            ].join("\n");
            const filePath = join(root, sourcePath);
            mkdirSync(dirname(filePath), { recursive: true });
            writeFileSync(filePath, source);
            const site = `${sourcePath}#run:generateText[1]`;
            const makeInventory = (fixtureMapping = "") => [
                "<!-- model-call-packages:start -->",
                "`ai`",
                "<!-- model-call-packages:end -->",
                "<!-- model-call-sites:start -->",
                `\`${site}\``,
                "<!-- model-call-sites:end -->",
                "<!-- model-call-fixtures:start -->",
                ...(fixtureMapping ? [`\`${fixtureMapping}\``] : []),
                "<!-- model-call-fixtures:end -->",
            ].join("\n");
            const fixtureSnapshot = { assistantRouting: [{ prompt: "Synthetic request" }] };

            const missingFixture = checkModelCallInventory({ sourcePaths: [sourcePath], inventory: makeInventory(), root, fixtureSnapshot });
            assert.ok(missingFixture.some((error) => error.includes("Model call site has no instruction fixture")));

            const covered = checkModelCallInventory(
                {
                    sourcePaths: [sourcePath],
                    inventory: makeInventory(`${site} => assistantRouting`),
                    root,
                    fixtureSnapshot
                }
            );
            assert.deepEqual(covered, []);

            const missingCapture = checkModelCallInventory(
                {
                    sourcePaths: [sourcePath],
                    inventory: makeInventory(`${site} => missingFixture`),
                    root,
                    fixtureSnapshot
                }
            );
            assert.ok(missingCapture.some((error) => error.includes("Model call fixture mapping has no captured request")));
        } finally {
            rmSync(root, { recursive: true, force: true });
        }
    }
);
