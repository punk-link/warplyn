import { validateArea, relativePath, exists } from "./product-model-validation.mjs";
import { createHash } from "node:crypto";
import { readFile, readdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import process from "node:process";
import { error as logError, log } from "node:console";
import Ajv from "ajv";
import { productImpact, lookupProduct } from "./product-queries.mjs";


const root = process.cwd();
const modelDirectory = resolve(root, "product-model", "areas");
const schemaPath = resolve(root, "product-model", "schema", "product-area.schema.json");
const contractReviewLength = 1500;


async function readJson(path) {
    return JSON.parse(await readFile(path, "utf8"));
}


async function areaFiles() {
    const entries = await readdir(modelDirectory, { withFileTypes: true });

    return entries
        .filter((entry) => entry.isFile() && entry.name.endsWith(".json"))
        .map((entry) => resolve(modelDirectory, entry.name));
}


async function filesUnder(directory) {
    const entries = await readdir(directory, { withFileTypes: true });
    const files = await Promise.all(
        entries.map(
            (entry) => {
                const path = resolve(directory, entry.name);

                return entry.isDirectory() ? filesUnder(path) : [path];
            }
        )
    );

    return files.flat();
}


async function testFiles() {
    const packagesDirectory = resolve(root, "packages");
    const workspaces = await readdir(packagesDirectory, { withFileTypes: true });
    const files = await Promise.all(
        workspaces.filter((entry) => entry.isDirectory()).map(
            async (entry) => {
                const workspace = resolve(packagesDirectory, entry.name);
                const packagePath = resolve(workspace, "package.json");
                if (!await exists(packagePath) || !(await readJson(packagePath)).scripts?.test)
                    return [];

                const sources = await Promise.all(
                    ["src", "tests"].map(
                        async (directory) => {
                            const sourcePath = resolve(workspace, directory);
                            return await exists(sourcePath) ? filesUnder(sourcePath) : [];
                        }
                    )
                );

                return sources.flat();
            }
        )
    );

    const testFilenamePattern = /\.test\.[cm]?[jt]sx?$/;

    return files.flat().filter((path) => testFilenamePattern.test(path));
}


function productScenarioIds(source) {
    const lineEndingPattern = /\bproduct(?: scenarios?)?:\s*([^\r\n]*)/gi;
    const lowercaseIdentifierPattern = /[a-z][a-z0-9-]*(?:\.[a-z0-9-]+)+/g;
    return [...source.matchAll(lineEndingPattern)]
        .flatMap((match) => match[1].match(lowercaseIdentifierPattern) ?? []);
}


function titleCaseStatus(status) {
    return `${status[0].toUpperCase()}${status.slice(1)}`;
}


function titleCaseArea(area) {
    return area.split("-").map((part) => `${part[0].toUpperCase()}${part.slice(1)}`).join(" ");
}


function generatedInventoryPath(area) {
    return resolve(root, "docs", "development", "product", `${area.area}-inventory.md`);
}


function normalizeLineEndings(source) {
    return source.replaceAll("\r\n", "\n");
}


function renderInventory(area) {
    const source = `product-model/areas/${area.area}.json`;
    const modelDigest = createHash("sha256").update(JSON.stringify(area)).digest("hex");
    const rows = area.capabilities.map(
        (capability) => [
            capability.id,
            capability.title,
            titleCaseStatus(capability.status),
            capability.relatedCapabilityIds?.join(", ") ?? "—",
        ].map((value) => value.replaceAll("|", "\\|")).join(" | ")
    );

    return [
        `# ${titleCaseArea(area.area)} inventory`,
        "",
        `[Contracts, persistence and scenarios](../../../${source}) · Regenerate with \`npm run product:docs -- ${area.area}\`.`,
        `<!-- Generated from model SHA-256 ${modelDigest} -->`,
        "",
        "| ID | Feature | Status | Related capabilities |",
        "|---|---|---|---|",
        ...rows.map((row) => `| ${row} |`),
        "",
    ].join("\n");
}


async function loadAreas(names = []) {
    const areas = await Promise.all((await areaFiles()).map(readJson));
    if (names.length === 0)
        return areas;

    const requested = new Set(names);
    const selected = areas.filter((area) => requested.delete(area.area));
    if (requested.size > 0)
        throw new Error(`Unknown product area${requested.size === 1 ? "" : "s"}: ${[...requested].join(", ")}`);

    return selected;
}


function checkGlobalIds(areas, collection, failures) {
    const owners = new Map();
    for (const area of areas) {
        for (const { id } of area[collection]) {
            const previous = owners.get(id);
            if (previous && previous !== area.area)
                failures.push(`Duplicate ${collection} ID ${id} in ${previous} and ${area.area}`);

            owners.set(id, area.area);
        }
    }
}


function reportLongContracts(areas) {
    const longContracts = areas.flatMap(({ capabilities }) => capabilities)
        .filter(({ contract }) => contract.length > contractReviewLength)
        .map(({ id, contract }) => `${id} (${contract.length})`);
    if (longContracts.length)
        logError(`Warning: review contracts over ${contractReviewLength} characters for repetition: ${longContracts.join(", ")}`);
}


async function check() {
    const { validator, files, areas, capabilityIds, scenarioIds, evidenceMarkers } = await loadValidationInputs();
    const failures = (await Promise.all(areas.map((area, index) => validateArea(area, files[index], validator, capabilityIds, evidenceMarkers)))).flat();
    checkGlobalIds(areas, "capabilities", failures);
    checkGlobalIds(areas, "scenarios", failures);
    failures.push(...validateEvidenceMarkers(evidenceMarkers, scenarioIds));

    failures.push(...await validateGeneratedInventories(areas));

    if (failures.length > 0) {
        for (const failure of failures)
            logError(failure);

        process.exitCode = 1;
        return;
    }

    reportLongContracts(areas);
    log(`Validated ${areas.length} product-model area${areas.length === 1 ? "" : "s"}.`);
}


async function loadValidationInputs() {
    const schema = await readJson(schemaPath);
    const validator = new Ajv({ allErrors: true, strict: true }).compile(schema);
    const files = await areaFiles();
    const areas = await Promise.all(files.map(readJson));
    const capabilityIds = new Set(areas.flatMap((area) => area.capabilities.map((capability) => capability.id)));
    const scenarioIds = new Set(areas.flatMap((area) => area.scenarios.map((scenario) => scenario.id)));
    const evidenceFiles = await testFiles();
    const evidenceMarkers = new Map(await Promise.all(evidenceFiles.map(async (path) => [path, new Set(productScenarioIds(await readFile(path, "utf8")))])));

    return { validator, files, areas, capabilityIds, scenarioIds, evidenceMarkers };
}


function validateEvidenceMarkers(evidenceMarkers, scenarioIds) {
    const failures = [];
    for (const [path, markers] of evidenceMarkers) {
        for (const scenarioId of markers) {
            if (!scenarioIds.has(scenarioId))
                failures.push(`${relativePath(path)}: references unknown product scenario ${scenarioId}`);
        }
    }

    return failures;
}


async function validateGeneratedInventories(areas) {
    const failures = [];
    for (const area of areas) {
        const generated = renderInventory(area);
        const inventoryPath = generatedInventoryPath(area);
        const existing = await exists(inventoryPath) ? await readFile(inventoryPath, "utf8") : "";
        if (normalizeLineEndings(existing) !== generated)
            failures.push(`${relativePath(inventoryPath)} is out of date; run npm run product:docs -- ${area.area}`);
    }

    return failures;
}


async function generate() {
    const areas = await loadAreas(process.argv.slice(3));
    for (const area of areas) {
        const inventoryPath = generatedInventoryPath(area);
        await writeFile(inventoryPath, renderInventory(area), "utf8");
        log(`Generated ${relativePath(inventoryPath)}.`);
    }
}


const command = process.argv[2] ?? "check";
if (command === "check")
    await check();
else if (command === "generate")
    await generate();
else if (command === "impact")
    log(JSON.stringify(productImpact(await loadAreas(), process.argv.slice(3)), null, 2));
else if (command === "lookup")
    log(JSON.stringify(lookupProduct(await loadAreas(), process.argv.slice(3)), null, 2));
else
    throw new Error(`Unknown product-model command: ${command}`);
