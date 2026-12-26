import { readFileSync, readdirSync } from "node:fs";
import { builtinModules } from "node:module";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import ts from "typescript";


const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const repositoryRoot = path.resolve(scriptDirectory, "../../..");
const inventoryPath = path.join(repositoryRoot, "docs", "development", "reference", "model-call-inventory.md");
const fixtureSnapshotPath = path.join(repositoryRoot, "packages", "server", "test-support", "effective-model-call-instruction-fixtures.json");
const modelCallNames = new Set(
    ["embed", "embedMany", "generateImage", "generateObject", "generateSpeech", "generateText",
        "generateVideo", "rerank", "speak", "streamObject", "streamText", "transcribe", "transcribeMany"]
);
const trustedModelAdapterPath = new RegExp(
    [
        "^packages/server/src/infrastructure/(?:editorial/(?:adapters|engines)/|",
        "assistant/ai-sdk-assistant(?:-agent|-executor|-action-intent-verifier)?\\.ts$|model-execution/)",
    ].join(""),
    "u"
);
const safeExternalPackages = new Set(["@napi-rs/keyring", "@skladno/shared", "yaml", "zod"]);
const nodeProtocolPrefixPattern = /^node:/u;
const testSourceFilenamePattern = /\.test(?:-utils)?\.ts$/u;
const modelCallPrefixPattern = /^(?:generate|stream|embed|rerank|transcribe|speak)(?:[A-Z]|$)/u;
const lowLevelModelMethodPattern = /^do(?:Generate|Stream|Embed|Rerank|Transcribe|Speak)(?:Image|Video)?$/u;
const agentConstructorNamePattern = /(?:^|\w)Agent$/u;
const inventoryEntryPattern = /`([^`]+)`/gu;
const fixtureMappingSeparator = " => ";
const builtinNames = new Set(builtinModules.flatMap((name) => [name, name.replace(nodeProtocolPrefixPattern, "")]));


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


function collectSourceModelCallSites(sourceFile, sourcePath) {
    const { namedImports, namespaceImports } = collectAiImports(sourceFile);
    collectLoaderBindings(sourceFile, namedImports, namespaceImports);

    const agentConstructors = getImportedAgentConstructors(namedImports);
    const agentVariables = findCreatedAgentVariables(sourceFile, namedImports, namespaceImports, agentConstructors);
    const counts = new Map();
    const sites = [];


    function addSite(node, invocation) {
        const owner = getCallOwner(node, sourceFile);
        const counterKey = `${owner}:${invocation}`;
        const occurrence = (counts.get(counterKey) ?? 0) + 1;
        counts.set(counterKey, occurrence);
        sites.push(`${sourcePath}#${owner}:${invocation}[${occurrence}]`);
    }


    function visit(node) {
        if (ts.isCallExpression(node)) {
            const directImport = ts.isIdentifier(node.expression) ? namedImports.get(node.expression.text) : undefined;
            const namespaceCall = ts.isPropertyAccessExpression(node.expression) && ts.isIdentifier(node.expression.expression) &&
                namespaceImports.has(node.expression.expression.text) ? node.expression.name.text : undefined;
            const directName = directImport ?? namespaceCall;
            if (directName && isModelCallName(directName))
                addSite(node, directName);

            const agentMethod = getAgentMethodCall(node, agentVariables);
            if (agentMethod)
                addSite(node, agentMethod);

            const lowLevelModelMethod = getLowLevelModelMethod(node.expression);
            if (lowLevelModelMethod)
                addSite(node, lowLevelModelMethod);
        }

        ts.forEachChild(node, visit);
    }


    visit(sourceFile);

    return sites;
}


function collectAiImports(sourceFile) {
    const namedImports = new Map();
    const namespaceImports = new Set();
    for (const statement of sourceFile.statements) {
        if (!ts.isImportDeclaration(statement) || !ts.isStringLiteral(statement.moduleSpecifier) ||
            getPackageName(statement.moduleSpecifier.text) !== "ai")
            continue;

        const bindings = statement.importClause?.namedBindings;
        if (bindings && ts.isNamedImports(bindings))
            for (const element of bindings.elements)
                namedImports.set(element.name.text, element.propertyName?.text ?? element.name.text);
        else if (bindings && ts.isNamespaceImport(bindings))
            namespaceImports.add(bindings.name.text);
    }

    return { namedImports, namespaceImports };
}


function getImportedAgentConstructors(namedImports) {
    const constructors = new Map();
    for (const [local, imported] of namedImports) {
        if (isAgentConstructorName(imported))
            constructors.set(local, imported);
    }

    return constructors;
}


function findCreatedAgentVariables(sourceFile, namedImports, namespaceImports, agentConstructors) {
    const declarations = findInitializedVariables(sourceFile);
    const variables = new Map();
    const defaultAgentName = [...agentConstructors.values()][0] ?? "Agent";
    let changed = true;
    while (changed) {
        changed = false;
        for (const declaration of declarations) {
            const variable = declaration.name.text;
            if (variables.has(variable))
                continue;

            const initializer = unwrapExpression(declaration.initializer);
            const owner = getAgentConstructorCall(initializer, namedImports, namespaceImports, agentConstructors) ??
                getAgentFactoryCall(initializer, namedImports, namespaceImports, defaultAgentName) ?? getAgentAlias(initializer, variables);
            if (!owner)
                continue;

            variables.set(variable, owner);
            changed = true;
        }
    }

    return variables;
}


function findInitializedVariables(sourceFile) {
    const declarations = [];


    function visit(node) {
        if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.initializer)
            declarations.push(node);

        ts.forEachChild(node, visit);
    }


    visit(sourceFile);

    return declarations;
}


function getAgentConstructorCall(expression, namedImports, namespaceImports, agentConstructors) {
    if (!ts.isNewExpression(expression))
        return undefined;

    return getImportedAgentConstructor(expression.expression, namedImports, namespaceImports, agentConstructors);
}


function getAgentFactoryCall(expression, namedImports, namespaceImports, defaultAgentName) {
    if (!ts.isCallExpression(expression))
        return undefined;

    const importedFactory = getImportedName(expression.expression, namedImports, namespaceImports);
    const propertyFactory = ts.isPropertyAccessExpression(expression.expression) ? expression.expression.name.text : undefined;
    const isImportedFactory = importedFactory === "createAgent";
    const isKnownLocalFactory = propertyFactory === "createAgent" && defaultAgentName !== "Agent";

    return isImportedFactory || isKnownLocalFactory ? defaultAgentName : undefined;
}


function getImportedAgentConstructor(expression, namedImports, namespaceImports, agentConstructors) {
    if (ts.isIdentifier(expression)) {
        const imported = namedImports.get(expression.text);
        return imported && agentConstructors.has(expression.text) ? imported : undefined;
    }

    if (!ts.isPropertyAccessExpression(expression) || !ts.isIdentifier(expression.expression) ||
        !namespaceImports.has(expression.expression.text))
        return undefined;

    const constructor = expression.name.text;

    return isAgentConstructorName(constructor) ? constructor : undefined;
}


function getImportedName(expression, namedImports, namespaceImports) {
    if (ts.isIdentifier(expression))
        return namedImports.get(expression.text);

    if (ts.isPropertyAccessExpression(expression) && ts.isIdentifier(expression.expression) &&
        namespaceImports.has(expression.expression.text))
        return expression.name.text;

    return undefined;
}


function getAgentAlias(expression, variables) {
    return ts.isIdentifier(expression) ? variables.get(expression.text) : undefined;
}


function getAgentMethodCall(node, agentVariables) {
    if (!ts.isPropertyAccessExpression(node.expression) || !["generate", "stream"].includes(node.expression.name.text) ||
        !ts.isIdentifier(node.expression.expression))
        return undefined;

    const owner = agentVariables.get(node.expression.expression.text);
    return owner ? `${owner}.${node.expression.name.text}` : undefined;
}


function getLowLevelModelMethod(expression) {
    if (!ts.isPropertyAccessExpression(expression) || !lowLevelModelMethodPattern.test(expression.name.text))
        return undefined;

    return expression.name.text;
}


function isAgentConstructorName(name) {
    return agentConstructorNamePattern.test(name);
}


function unwrapExpression(node) {
    if (ts.isAwaitExpression(node) || ts.isParenthesizedExpression(node) || ts.isAsExpression(node) ||
        ts.isTypeAssertionExpression(node) || ts.isNonNullExpression(node) || ts.isSatisfiesExpression(node))
        return unwrapExpression(node.expression);

    return node;
}


function getCallOwner(node, sourceFile) {
    for (let current = node.parent; current && current !== sourceFile; current = current.parent) {
        if (ts.isMethodDeclaration(current)) {
            const className = ts.isClassLike(current.parent) && current.parent.name ? current.parent.name.text : "module";
            return `${className}.${getDeclarationName(current.name)}`;
        }

        if (ts.isFunctionDeclaration(current) && current.name)
            return current.name.text;

        if (ts.isVariableDeclaration(current) && current.initializer &&
            (ts.isArrowFunction(current.initializer) || ts.isFunctionExpression(current.initializer)) && ts.isIdentifier(current.name))
            return current.name.text;
    }

    return "module";
}


function getDeclarationName(name) {
    if (ts.isIdentifier(name))
        return name.text;

    if (ts.isStringLiteral(name) || ts.isNumericLiteral(name))
        return name.text;

    return "computed";
}


function isModelCallName(name) {
    return modelCallNames.has(name) || modelCallPrefixPattern.test(name) || lowLevelModelMethodPattern.test(name);
}


function collectLoaderBindings(sourceFile, namedImports, namespaceImports) {
    function visit(node) {
        if (ts.isVariableDeclaration(node) && node.initializer) {
            const initializer = unwrapLoaderExpression(node.initializer);
            if (ts.isCallExpression(initializer) && isAiModuleLoader(initializer)) {
                if (ts.isIdentifier(node.name))
                    namespaceImports.add(node.name.text);
                else if (ts.isObjectBindingPattern(node.name))
                    for (const element of node.name.elements) {
                        if (element.dotDotDotToken || !ts.isIdentifier(element.name))
                            continue;

                        const importedName = element.propertyName && ts.isIdentifier(element.propertyName)
                            ? element.propertyName.text : element.name.text;
                        namedImports.set(element.name.text, importedName);
                    }
            }
        }

        ts.forEachChild(node, visit);
    }


    visit(sourceFile);
}


function unwrapLoaderExpression(node) {
    if (ts.isAwaitExpression(node) || ts.isParenthesizedExpression(node))
        return unwrapLoaderExpression(node.expression);

    return node;
}


function isAiModuleLoader(node) {
    return node.arguments.length === 1 && ts.isStringLiteral(node.arguments[0]) && node.arguments[0].text === "ai" &&
        (node.expression.kind === ts.SyntaxKind.ImportKeyword || ts.isIdentifier(node.expression) && node.expression.text === "require");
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


function getPackageName(specifier) {
    if (!specifier || isBuiltin(specifier) || specifier.startsWith(".") || specifier.startsWith("/") || specifier.startsWith("#"))
        return undefined;

    const segments = specifier.split("/");
    return specifier.startsWith("@") ? segments.slice(0, 2).join("/") : segments[0];
}


function isBuiltin(specifier) {
    const normalized = specifier.replace(nodeProtocolPrefixPattern, "");
    return builtinNames.has(specifier) || builtinNames.has(normalized) ||
        [...builtinNames].some((name) => normalized.startsWith(`${name}/`));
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
