import assert from "node:assert/strict";
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import test from "node:test";


const scriptDirectory = dirname(fileURLToPath(import.meta.url));
const checker = resolve(scriptDirectory, "product-model.mjs");
const schema = resolve(scriptDirectory, "../..", "product-model", "schema", "product-area.schema.json");


function impact(root, ...args) {
    const result = spawnSync(process.execPath, [checker, "impact", ...args], { cwd: root, encoding: "utf8" });
    assert.equal(result.status, 0, result.stderr);
    return JSON.parse(result.stdout);
}


async function fixture(marker, testDirectory = "src") {
    const root = await mkdtemp(resolve(tmpdir(), "skladno-product-model-"));
    await mkdir(resolve(root, "product-model", "areas"), { recursive: true });
    await mkdir(resolve(root, "product-model", "schema"), { recursive: true });
    await mkdir(resolve(root, "docs", "development", "product"), { recursive: true });
    await mkdir(resolve(root, "packages", "example", "src"), { recursive: true });
    await mkdir(resolve(root, "packages", "example", testDirectory), { recursive: true });
    await cp(schema, resolve(root, "product-model", "schema", "product-area.schema.json"));
    await writeFile(resolve(root, "packages", "example", "package.json"), JSON.stringify({ scripts: { test: "node --test src/**/*.test.mjs" } }));
    await writeFile(resolve(root, "packages", "example", testDirectory, "example.test.mjs"), `// product: ${marker}\n`);
    await writeFile(
        resolve(root, "product-model", "areas", "example.json"),
        JSON.stringify(
            exampleProductArea(testDirectory)
        )
    );

    spawnSync(process.execPath, [checker, "generate"], { cwd: root });

    return root;
}


test(
    "product checker discovers evidence in a separate workspace tests directory",
    async (context) => {
        const root = await fixture("example.scenario", "tests");
        context.after(() => rm(root, { recursive: true, force: true }));
        const result = spawnSync(process.execPath, [checker, "check"], { cwd: root, encoding: "utf8" });
        assert.equal(result.status, 0, result.stderr);
    }
);


test(
    "product checker accepts linked scenarios and rejects unknown markers",
    async (context) => {
        const validRoot = await fixture("example.scenario");
        const invalidRoot = await fixture("example.scenario, example.unknown");
        context.after(() => Promise.all([validRoot, invalidRoot].map((root) => rm(root, { recursive: true, force: true }))));
        const inventory = resolve(validRoot, "docs", "development", "product", "example-inventory.md");
        await writeFile(inventory, (await readFile(inventory, "utf8")).replaceAll("\n", "\r\n"));

        const valid = spawnSync(process.execPath, [checker, "check"], { cwd: validRoot, encoding: "utf8" });
        assert.equal(valid.status, 0, valid.stderr);

        const invalid = spawnSync(process.execPath, [checker, "check"], { cwd: invalidRoot, encoding: "utf8" });
        assert.equal(invalid.status, 1);
        const referencesUnknownProductPattern = /references unknown product scenario example\.unknown/;
        assert.match(invalid.stderr, referencesUnknownProductPattern);
    }
);


test(
    "impact summarizes the same owner matches as full records",
    async (context) => {
        const root = await fixture("example.scenario");
        context.after(() => rm(root, { recursive: true, force: true }));
        const model = JSON.parse(await readFile(resolve(root, "product-model/areas/example.json"), "utf8"));
        const { area, capabilities, scenarios } = model;
        const paths = ["packages\\example\\src\\example.test.mjs", "packages/example/src"];
        assert.deepEqual(impact(root, "--full", ...paths), [{ area, capabilities, scenarios }]);
        for (const path of ["./packages/example/src/child.ts", "packages/example/", ".\\packages\\example\\src\\", "."])
            assert.deepEqual(impact(root, "--full", path), [{ area, capabilities, scenarios }]);

        assert.deepEqual(
            impact(root, ...paths),
            [
                {
                    area,
                    capabilities: [{ id: "example.capability", title: "Example capability", status: "implemented" }],
                    scenarios: [{ id: "example.scenario", title: "Example scenario", capabilityIds: ["example.capability"] }],
                }
            ]
        );
        assert.deepEqual(impact(root, "packages/example/src-other"), []);
        assert.deepEqual(impact(root, "--full"), []);
    }
);


test(
    "long contracts warn without blocking validation or changing lookup output",
    async (context) => {
        const root = await fixture("example.scenario");
        context.after(() => rm(root, { recursive: true, force: true }));
        const path = resolve(root, "product-model/areas/example.json");
        const model = JSON.parse(await readFile(path, "utf8"));
        const options = { cwd: root, encoding: "utf8" };
        for (const length of [1500, 1501]) {
            model.capabilities[0].contract = "A".repeat(length);
            await writeFile(path, JSON.stringify(model));
            const generated = spawnSync(process.execPath, [checker, "generate"], options);
            assert.equal(generated.status, 0, generated.stderr);
            const checked = spawnSync(process.execPath, [checker, "check"], options);
            assert.equal(checked.status, 0, checked.stderr);
            if (length === 1500)
                assert.equal(checked.stderr, "");
            else
                assert.ok(checked.stderr.includes("example.capability (1501)"));

            const lookup = spawnSync(process.execPath, [checker, "lookup", "example.capability"], options);
            assert.equal(lookup.status, 0, lookup.stderr);
            assert.equal(lookup.stderr, "");
            assert.deepEqual(JSON.parse(lookup.stdout)[0].capabilities, model.capabilities);
        }
    }
);


test(
    "compact inventories link to the model and detect changes to omitted fields",
    async (context) => {
        const root = await fixture("example.scenario");
        context.after(() => rm(root, { recursive: true, force: true }));
        const index = await readFile(resolve(root, "docs/development/product/example-inventory.md"), "utf8");
        assert.ok(index.includes("../../../product-model/areas/example.json"));
        assert.ok(index.includes("| example.capability | Example capability | Implemented |"));
        assert.ok(!index.includes("The example remains available."));
        assert.ok(!index.includes("No persistence."));
        const path = resolve(root, "product-model/areas/example.json");
        const model = JSON.parse(await readFile(path, "utf8"));
        model.capabilities[0].contract = "A changed contract.";
        await writeFile(path, JSON.stringify(model));
        const result = spawnSync(process.execPath, [checker, "check"], { cwd: root, encoding: "utf8" });
        assert.equal(result.status, 1);
        assert.ok(result.stderr.includes("example-inventory.md is out of date"));
    }
);


test(
    "lookup returns full records for exact IDs and rejects incomplete results",
    async (context) => {
        const root = await fixture("example.scenario");
        context.after(() => rm(root, { recursive: true, force: true }));
        const lookup = (...ids) => spawnSync(process.execPath, [checker, "lookup", ...ids], { cwd: root, encoding: "utf8" });
        const [full] = impact(root, "--full", ".");
        assert.deepEqual(JSON.parse(lookup("example.scenario").stdout), [{ ...full, capabilities: [] }]);
        assert.deepEqual(JSON.parse(lookup("example.capability", "example.scenario").stdout), [full]);
        const invalid = lookup("example.capability", "example.unknown");
        assert.equal(invalid.status, 1);
        assert.ok(invalid.stderr.includes("Unknown product IDs: example.unknown"));
        assert.equal(lookup().status, 1);
    }
);


test(
    "checker rejects duplicate IDs across areas, missing scenarios and unspecified partial limitations",
    async (context) => {
        const root = await fixture("example.scenario");
        context.after(() => rm(root, { recursive: true, force: true }));
        const directory = resolve(root, "product-model/areas");
        const model = JSON.parse(await readFile(resolve(directory, "example.json"), "utf8"));
        model.area = "other";
        const [capability] = model.capabilities;
        model.capabilities.push({ ...capability, id: "other.uncovered" }, { ...capability, id: "other.partial", status: "partial" });
        await writeFile(resolve(directory, "other.json"), JSON.stringify(model));
        const result = spawnSync(process.execPath, [checker, "check"], { cwd: root, encoding: "utf8" });
        assert.equal(result.status, 1);
        assert.ok(result.stderr.includes("Duplicate capabilities ID example.capability"));
        assert.ok(result.stderr.includes("Duplicate scenarios ID example.scenario"));
        assert.ok(result.stderr.includes("other.uncovered needs a scenario"));
        assert.ok(result.stderr.includes("other.partial needs a concrete limitation"));
    }
);


function exampleProductArea(testDirectory) {
    return {
        schemaVersion: 2,
        area: "example",
        capabilities: [
            {
                id: "example.capability",
                area: "Example",
                title: "Example capability",
                status: "implemented",
                owners: ["packages/example/src"],
                contract: "The example remains available.",
                persistence: "No persistence.",
            }
        ],
        scenarios: [
            {
                id: "example.scenario",
                title: "Example scenario",
                capabilityIds: ["example.capability"],
                preconditions: ["The example exists."],
                event: "The example runs.",
                expected: ["The example succeeds."],
                forbidden: ["The example disappears."],
                evidence: { kind: "automated", path: `packages/example/${testDirectory}/example.test.mjs` },
            }
        ],
    };
}
