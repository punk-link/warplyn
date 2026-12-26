import { collectSourceModelCallSites, getPackageName, isBuiltin } from "./model-call-source-analysis.mjs";

import { readFileSync, readdirSync } from "node:fs";

import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import ts from "typescript";


const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const repositoryRoot = path.resolve(scriptDirectory, "../../..");
const inventoryPath = path.join(repositoryRoot, "docs", "development", "reference", "model-call-inventory.md");
const fixtureSnapshotPath = path.join(repositoryRoot, "packages", "server", "test-support", "effective-model-call-instruction-fixtures.json");
const trustedModelAdapterPath = new RegExp(
    [
        "^packages/server/src/infrastructure/(?:editorial/(?:adapters|engines)/|",
        "assistant/ai-sdk-assistant(?:-agent|-executor|-action-intent-verifier)?\\.ts$|model-execution/)",
    ].join(""),
    "u"
);
const safeExternalPackages = new Set(["@napi-rs/keyring", "@skladno/shared", "yaml", "zod"]);
const testSourceFilenamePattern = /\.test(?:-utils)?\.ts$/u;
const inventoryEntryPattern = /`([^`]+)`/gu;
const fixtureMappingSeparator = " => ";


export function collectProductionServerSources(root = repositoryRoot) {
    const sourceRoot = path.join(root, "packages", "server", "src");
    const sources = [];
    collectProductionSources(sourceRoot, root, sources);

    return sources.sort();
}


export function findModelCallSites(sourcePaths, root = repositoryRoot) {
    const sites = [];
    for (const sourcePath of sourcePaths) {
        const source = readFileSync(path.join(root, sourcePath), "utf8");
        const sourceFile = ts.createSourceFile(sourcePath, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
        sites.push(...collectSourceModelCallSites(sourceFile, sourcePath));
    }

    return sites;
}


export function findModelAdapterPackages(sourcePaths, root = repositoryRoot) {
    const packages = new Set();
    for (const sourcePath of sourcePaths.filter((candidate) => trustedModelAdapterPath.test(candidate))) {
        const source = readFileSync(path.join(root, sourcePath), "utf8");
        const sourceFile = ts.createSourceFile(sourcePath, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
        for (const specifier of collectModuleSpecifiers(sourceFile)) {
            const packageName = getPackageName(specifier);
            if (packageName && !safeExternalPackages.has(packageName) && !isBuiltin(specifier))
                packages.add(packageName);
        }
    }

    return [...packages].sort();
}


export function checkModelCallInventory({ sourcePaths, inventory, root = repositoryRoot, fixtureSnapshot }) {
    const actualSites = findModelCallSites(sourcePaths, root);
    const expectedSites = readInventorySection(inventory, "model-call-sites");
    const actualPackages = findModelAdapterPackages(sourcePaths, root);
    const expectedPackages = readInventorySection(inventory, "model-call-packages");
    const fixtureMappings = readInventorySection(inventory, "model-call-fixtures");
    const fixtures = fixtureSnapshot ?? JSON.parse(readFileSync(path.join(root, path.relative(repositoryRoot, fixtureSnapshotPath)), "utf8"));

    return [
        ...compareEntries("model call site", actualSites, expectedSites),
        ...compareEntries("model adapter package", actualPackages, expectedPackages),
        ...compareFixtureCoverage(actualSites, fixtureMappings, fixtures),
    ];
}


function compareFixtureCoverage(actualSites, entries, fixtures) {
    const actualSiteSet = new Set(actualSites);
    const coveredSites = new Set();
    const seenMappings = new Set();
    const errors = [];
    for (const entry of entries) {
        const mapping = readFixtureMapping(entry);
        if (!mapping) {
            errors.push(`Invalid model call fixture mapping: ${entry}`);
            continue;
        }

        errors.push(...inspectFixtureMapping(mapping, actualSiteSet, fixtures, seenMappings.has(mapping.key)));
        seenMappings.add(mapping.key);
        coveredSites.add(mapping.site);
    }

    for (const site of actualSiteSet) {
        if (!coveredSites.has(site))
            errors.push(`Model call site has no instruction fixture: ${site}`);
    }

    return errors;
}


function readFixtureMapping(entry) {
    const separatorIndex = entry.indexOf(fixtureMappingSeparator);
    if (separatorIndex < 0)
        return undefined;

    const site = entry.slice(0, separatorIndex);
    const fixturePath = entry.slice(separatorIndex + fixtureMappingSeparator.length);

    return { site, fixturePath, key: `${site}${fixtureMappingSeparator}${fixturePath}` };
}


function inspectFixtureMapping(mapping, actualSites, fixtures, duplicate) {
    const errors = [];
    if (duplicate)
        errors.push(`Duplicate model call fixture mapping: ${mapping.key}`);

    if (!actualSites.has(mapping.site))
        errors.push(`Stale model call fixture mapping: ${mapping.key}`);

    if (!isCapturedFixturePath(fixtures, mapping.fixturePath))
        errors.push(`Model call fixture mapping has no captured request: ${mapping.key}`);

    return errors;
}


function isCapturedFixturePath(fixtures, fixturePath) {
    let value = fixtures;
    for (const segment of fixturePath.split(".")) {
        if (!value || typeof value !== "object" || !(segment in value))
            return false;

        value = value[segment];
    }

    return Array.isArray(value) && value.length > 0;
}


function collectProductionSources(directory, root, sources) {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
        const absolutePath = path.join(directory, entry.name);
        if (entry.isDirectory()) {
            if (entry.name !== "test-support")
                collectProductionSources(absolutePath, root, sources);

            continue;
        }

        const sourcePath = toPosix(path.relative(root, absolutePath));
        if (sourcePath.endsWith(".ts") && !testSourceFilenamePattern.test(sourcePath))
            sources.push(sourcePath);
    }
}


function collectModuleSpecifiers(sourceFile) {
    const specifiers = [];
    for (const statement of sourceFile.statements) {
        if ((ts.isImportDeclaration(statement) || ts.isExportDeclaration(statement)) &&
            statement.moduleSpecifier && ts.isStringLiteral(statement.moduleSpecifier))
            specifiers.push(statement.moduleSpecifier.text);
    }


    function visit(node) {
        if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword &&
            node.arguments.length === 1 && ts.isStringLiteral(node.arguments[0]))
            specifiers.push(node.arguments[0].text);

        if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && node.expression.text === "require" &&
            node.arguments.length === 1 && ts.isStringLiteral(node.arguments[0]))
            specifiers.push(node.arguments[0].text);

        if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument) && ts.isStringLiteral(node.argument.literal))
            specifiers.push(node.argument.literal.text);

        ts.forEachChild(node, visit);
    }


    visit(sourceFile);

    return specifiers;
}


function readInventorySection(inventory, sectionName) {
    const startMarker = `<!-- ${sectionName}:start -->`;
    const endMarker = `<!-- ${sectionName}:end -->`;
    const start = inventory.indexOf(startMarker);
    const end = inventory.indexOf(endMarker);
    if (start < 0 || end < start)
        throw new Error(`Model call inventory is missing the ${sectionName} section.`);

    return [...inventory.slice(start + startMarker.length, end).matchAll(inventoryEntryPattern)].map((match) => match[1]).sort();
}


function compareEntries(label, actualEntries, expectedEntries) {
    const actual = new Set(actualEntries);
    const expected = new Set(expectedEntries);
    return [
        ...[...actual].filter((entry) => !expected.has(entry)).map((entry) => `Unregistered ${label}: ${entry}`),
        ...[...expected].filter((entry) => !actual.has(entry)).map((entry) => `Stale ${label} entry: ${entry}`),
    ];
}


function toPosix(filePath) {
    return filePath.split(path.sep).join("/");
}


function main() {
    const sourcePaths = collectProductionServerSources();
    const inventory = readFileSync(inventoryPath, "utf8");
    const errors = checkModelCallInventory({ sourcePaths, inventory });
    if (errors.length > 0) {
        process.stderr.write("Model call inventory is out of date:\n");
        for (const error of errors)
            process.stderr.write(`- ${error}\n`);

        process.exitCode = 1;

        return;
    }

    process.stdout.write(
        `Checked ${findModelCallSites(sourcePaths).length} model invocation sites and ` +
        `${findModelAdapterPackages(sourcePaths).length} provider packages against the reviewed inventory.\n`
    );
}


if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url))
    main();
