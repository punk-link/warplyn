import { spawnSync } from "node:child_process";
import { builtinModules } from "node:module";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

import dependencyCruiserConfig from "../../../.dependency-cruiser.mjs";


const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const repositoryRoot = path.resolve(scriptDirectory, "../../..");
const dependencyCruiserCli = path.join(repositoryRoot, "node_modules", "dependency-cruiser", "bin", "dependency-cruiser.mjs");
const configPath = path.join(repositoryRoot, ".dependency-cruiser.mjs");
const legacyExceptionsPath = path.join(scriptDirectory, "server-architecture-boundaries.legacy.json");
const inputGlob = "packages/server/src/**/*.ts";
const exceptionSchemaVersion = 1;
const unresolvableRule = "server-no-unresolved-imports";
const privateFeatureImportRule = "server-feature-imports-only-public-contracts";
const providerImportRule = "server-provider-sdk-only-infrastructure";
const safeExternalPackages = new Set(["@napi-rs/keyring", "@skladno/shared", "yaml", "zod"]);
const nodeProtocolPrefixPattern = /^node:/u;
const nodeBuiltins = new Set(builtinModules.flatMap((name) => [name, name.replace(nodeProtocolPrefixPattern, "")]));
const trustedModelAdapterPath = new RegExp(
    [
        "^packages/server/src/infrastructure/(?:editorial/(?:adapters|engines)/|",
        "assistant/ai-sdk-assistant(?:-agent|-executor|-action-intent-verifier)?\\.ts$|model-execution/)",
    ].join(""),
    "u"
);
const configuredFeatureBoundaryRules = new Set(
    ["server-assistant-no-editorial-imports", "server-editorial-no-assistant-imports",
        "server-skills-no-editorial-imports", "server-assistant-no-private-skill-imports", "server-assistant-only-public-skill-contracts",
        "server-editorial-no-skill-imports", "server-skills-no-assistant-execution-imports"]
);
const publicFeatureContracts = new Set(
    [
        "packages/server/src/application/articles/article-service.ts",
        "packages/server/src/application/articles/article-store.ts",
        "packages/server/src/application/editorial/metadata/article-title-generator.ts",
        "packages/server/src/application/editorial/metadata/revision-description-generator.ts",
        "packages/server/src/application/editorial/engine/editorial-engine.ts",
        "packages/server/src/application/editorial/translation/translation.ts",
        "packages/server/src/application/publishing/publishing-service.ts",
        "packages/server/src/application/settings/settings-store.ts",
        "packages/server/src/application/settings/connections/credential-store.ts",
        "packages/server/src/application/telemetry/model-usage.ts",
        "packages/server/src/application/telemetry/telemetry-observer.ts",
    ]
);
const testSourceFilenamePattern = /\.test(?:-utils)?\.ts$/;
const applicationFeaturePathPattern = /^packages\/server\/src\/application\/([^/]+)\//u;
const featureOwnerPathPattern = /^packages\/server\/src\/(?:application|infrastructure)\/([^/]+)\//u;
const githubIssuePattern = /^https:\/\/github\.com\/punk-link\/warplyn\/issues\/\d+$/;
const forbiddenPathCharacters = ["?", "*", "[", "]", "\\"];


function isProductionSource(sourcePath) {
    return sourcePath.startsWith("packages/server/src/") &&
        sourcePath.endsWith(".ts") &&
        !sourcePath.includes("/test-support/") &&
        !testSourceFilenamePattern.test(sourcePath);
}


async function collectProductionSources(directoryPath, repositoryRelativeDirectory) {
    const entries = await readdir(directoryPath, { withFileTypes: true });
    const sourcePaths = [];

    for (const entry of entries) {
        const absolutePath = path.join(directoryPath, entry.name);
        const relativePath = `${repositoryRelativeDirectory}/${entry.name}`;

        if (entry.isDirectory()) {
            if (entry.name !== "test-support")
                sourcePaths.push(...await collectProductionSources(absolutePath, relativePath));

            continue;
        }

        if (isProductionSource(relativePath))
            sourcePaths.push(relativePath);
    }

    return sourcePaths;
}


function runDependencyCruiser(root) {
    const result = spawnSync(
        process.execPath,
        [
            dependencyCruiserCli,
            "--config",
            configPath,
            "--output-type",
            "json",
            inputGlob,
        ],
        {
            cwd: root,
            encoding: "utf8",
            maxBuffer: 10 * 1024 * 1024,
        }
    );

    if (result.error)
        throw new Error(`Could not start dependency-cruiser: ${result.error.message}`);

    let report;
    try {
        report = JSON.parse(result.stdout);
    } catch {
        throw new Error(`dependency-cruiser returned no JSON report. ${result.stderr.trim()}`);
    }

    return report;
}


function violationKey(ruleName, from, to) {
    return JSON.stringify([ruleName, from, to]);
}


function getFeatureNames(expectedSources) {
    return new Set(
        expectedSources.flatMap(
            (sourcePath) => {
                const feature = sourcePath.match(applicationFeaturePathPattern)?.[1];
                return feature && !["errors", "model-execution"].includes(feature) ? [feature] : [];
            }
        )
    );
}


function getFeatureOwner(sourcePath, featureNames) {
    const feature = sourcePath.match(featureOwnerPathPattern)?.[1];
    return featureNames.has(feature) ? feature : undefined;
}


function isPublicFeatureContract(sourcePath, feature) {
    return sourcePath === `packages/server/src/application/${feature}/index.ts` ||
        sourcePath.startsWith(`packages/server/src/application/${feature}/contracts/`) || publicFeatureContracts.has(sourcePath);
}


function matchesRulePath(condition, sourcePath) {
    if (!condition?.path)
        return true;

    const pathPattern = new RegExp(condition.path, "u");
    if (!pathPattern.test(sourcePath))
        return false;

    if (!condition.pathNot)
        return true;

    const excludedPathPattern = new RegExp(condition.pathNot, "u");

    return !excludedPathPattern.test(sourcePath);
}


function isCoveredByConfiguredRule(from, to) {
    return dependencyCruiserConfig.forbidden.some(
        (rule) => configuredFeatureBoundaryRules.has(rule.name) &&
        matchesRulePath(rule.from, from) && matchesRulePath(rule.to, to)
    );
}


function getPrivateFeatureImportViolations(modules, expectedSources) {
    const featureNames = getFeatureNames(expectedSources);
    const violations = [];
    for (const module of modules) {
        const fromFeature = getFeatureOwner(module.source, featureNames);
        if (!fromFeature)
            continue;

        for (const dependency of module.dependencies ?? []) {
            const target = dependency.resolved;
            const toFeature = typeof target === "string" ? getFeatureOwner(target, featureNames) : undefined;
            if (!toFeature || fromFeature === toFeature || isPublicFeatureContract(target, toFeature) ||
                isCoveredByConfiguredRule(module.source, target))
                continue;

            violations.push({ rule: { name: privateFeatureImportRule }, from: module.source, to: target });
        }
    }

    return violations;
}


function getPackageName(specifier) {
    if (typeof specifier !== "string" || !specifier || specifier.startsWith(".") || specifier.startsWith("/") ||
        specifier.startsWith("node:") || specifier.startsWith("#"))
        return undefined;

    const segments = specifier.split("/");
    return specifier.startsWith("@") ? segments.slice(0, 2).join("/") : segments[0];
}


function isExternalResolvedPath(target) {
    return typeof target === "string" && !target.startsWith("packages/server/src/") &&
        !target.startsWith("packages/shared/src/") && !target.startsWith("packages/shared/dist/");
}


function getUnknownExternalImportViolations(modules) {
    const violations = [];
    for (const module of modules) {
        if (!isProductionSource(module.source) || trustedModelAdapterPath.test(module.source))
            continue;

        for (const dependency of module.dependencies ?? []) {
            const target = dependency.resolved;
            const packageName = getPackageName(dependency.module);
            const isBuiltin = packageName && [...nodeBuiltins].some((name) => packageName === name || packageName.startsWith(`${name}/`));
            if (!isExternalResolvedPath(target) || !packageName || isBuiltin || safeExternalPackages.has(packageName))
                continue;

            violations.push({ rule: { name: providerImportRule }, from: module.source, to: target });
        }
    }

    return violations;
}


function isExactManifestPath(value) {
    if (typeof value !== "string")
        return false;

    const segments = value.split("/");
    return segments.every((segment) => segment.length > 0 && segment !== "." && segment !== "..") &&
        !forbiddenPathCharacters.some((character) => value.includes(character));
}


function validateExceptions(exceptions, knownRuleNames) {
    const errors = [];
    const seen = new Set();

    if (!exceptions || exceptions.schemaVersion !== exceptionSchemaVersion || !Array.isArray(exceptions.exceptions))
        return ["Legacy exception file has an unsupported or invalid schema."];

    for (const exception of exceptions.exceptions) {
        errors.push(...inspectException(exception, knownRuleNames));
        const ruleName = exception?.rule;
        const key = violationKey(ruleName, exception?.from, exception?.to);
        if (seen.has(key))
            errors.push(`Duplicate exception: ${String(exception?.from)} -> ${String(exception?.to)} (${ruleName})`);

        seen.add(key);
    }

    return errors;
}


function inspectException(exception, knownRuleNames) {
    const errors = [];
    const ruleName = exception?.rule;
    if (!knownRuleNames.has(ruleName))
        errors.push(`Exception names unknown rule: ${ruleName ?? "(missing)"}`);

    if (ruleName === unresolvableRule)
        errors.push("Unresolved imports cannot be excepted.");

    if (!hasExactExceptionPaths(exception))
        errors.push(`Exception must name exact source and target paths: ${String(exception?.from)} -> ${String(exception?.to)}`);

    if (typeof exception?.owner !== "string" || exception.owner.trim().length === 0)
        errors.push(`Exception has no owner: ${String(exception?.from)} -> ${String(exception?.to)}`);

    if (typeof exception?.reason !== "string" || exception.reason.trim().length === 0)
        errors.push(`Exception has no reason: ${String(exception?.from)} -> ${String(exception?.to)}`);

    if (typeof exception?.removalIssue !== "string" || !githubIssuePattern.test(exception.removalIssue))
        errors.push(`Exception has no valid removal issue: ${String(exception?.from)} -> ${String(exception?.to)}`);

    return errors;
}


function hasExactExceptionPaths(exception) {
    const exactSourcePath = isExactManifestPath(exception?.from) &&
            exception.from.startsWith("packages/server/src/");
    const exactTargetPath = isExactManifestPath(exception?.to) &&
            (exception.to.startsWith("packages/server/src/") || exception.to.startsWith("node_modules/"));
    const exactPaths = exactSourcePath && exactTargetPath;

    return exactPaths;
}


function checkReport(report, exceptions, expectedSources) {
    const graph = inspectDependencyGraph(report, expectedSources);
    const { errors, modules } = graph;
    const knownRuleNames = new Set([...dependencyCruiserConfig.forbidden.map((rule) => rule.name), privateFeatureImportRule]);
    errors.push(...validateExceptions(exceptions, knownRuleNames));
    const currentViolations = collectDependencyViolations(report?.summary, modules, expectedSources);
    const excepted = inspectExceptedViolations(currentViolations, exceptions);
    errors.push(...excepted.errors);

    return {
        errors,
        productionSourceCount: graph.productionSourceCount,
        graphModuleCount: modules.length,
        violationCount: currentViolations.length,
        exceptionCount: excepted.exceptionCount,
    };
}


function inspectDependencyGraph(report, expectedSources) {
    const errors = [];
    const modules = Array.isArray(report?.modules) ? report.modules : [];
    const summary = report?.summary;
    const serverSources = new Set(modules.map((module) => module.source).filter(isProductionSource));
    const missingSources = expectedSources.filter((sourcePath) => !serverSources.has(sourcePath));
    const availableTypeScript = summary?.environment?.transpilersFound?.some(
        (transpiler) =>
            transpiler.name === "typescript" && transpiler.available
    );
    if (!summary || summary.totalCruised === 0 || modules.length === 0)
        errors.push("Dependency-cruiser produced an empty graph; check the explicit source glob.");

    if (serverSources.size === 0)
        errors.push("Dependency graph contains no production server source files.");

    if (!availableTypeScript)
        errors.push("Dependency-cruiser cannot load the project's TypeScript compiler.");

    if (missingSources.length > 0)
        errors.push(`Dependency graph omitted production source files: ${missingSources.join(", ")}`);

    return { errors, modules, productionSourceCount: serverSources.size };
}


function collectDependencyViolations(summary, modules, expectedSources) {
    const currentViolations = Array.isArray(summary?.violations) ? [...summary.violations] : [];
    const currentViolationKeys = new Set(
        currentViolations.map(
            (violation) =>
                violationKey(violation.rule?.name, violation.from, violation.to)
        )
    );
    const additionalViolations = [...getPrivateFeatureImportViolations(modules, expectedSources), ...getUnknownExternalImportViolations(modules)];
    for (const violation of additionalViolations) {
        const key = violationKey(violation.rule.name, violation.from, violation.to);
        if (!currentViolationKeys.has(key)) {
            currentViolations.push(violation);
            currentViolationKeys.add(key);
        }
    }

    return currentViolations;
}


function inspectExceptedViolations(currentViolations, exceptions) {
    const errors = [];
    const liveKeys = new Set(
        currentViolations.map(
            (violation) =>
                violationKey(violation.rule?.name, violation.from, violation.to)
        )
    );
    const exceptionEntries = Array.isArray(exceptions?.exceptions) ? exceptions.exceptions : [];
    const exceptionsByKey = new Map(
        exceptionEntries.map(
            (exception) => [
                violationKey(exception.rule, exception.from, exception.to),
                exception,
            ]
        )
    );
    for (const violation of currentViolations) {
        const key = violationKey(violation.rule?.name, violation.from, violation.to);
        if (!exceptionsByKey.has(key))
            errors.push(`New ${violation.rule?.name ?? "unknown"} edge: ${violation.from} -> ${violation.to}`);
    }

    for (const [key, exception] of exceptionsByKey) {
        if (!liveKeys.has(key))
            errors.push(`Obsolete exception: ${exception.from} -> ${exception.to} (${exception.rule})`);
    }

    return { errors, exceptionCount: exceptionEntries.length };
}


export async function checkServerArchitecture({ root = repositoryRoot, exceptions, report } = {}) {
    const exceptionData = exceptions ?? JSON.parse(await readFile(legacyExceptionsPath, "utf8"));
    const serverSourceDirectory = path.join(root, "packages", "server", "src");
    const expectedSources = await collectProductionSources(serverSourceDirectory, "packages/server/src");
    const dependencyReport = report ?? runDependencyCruiser(root);

    return checkReport(dependencyReport, exceptionData, expectedSources);
}


async function main() {
    const result = await checkServerArchitecture();

    if (result.errors.length > 0) {
        process.stderr.write("Server architecture boundary violations:\n");
        for (const error of result.errors)
            process.stderr.write(`- ${error}\n`);

        process.exitCode = 1;

        return;
    }

    process.stdout.write(
        `Checked ${result.productionSourceCount} production server files (${result.graphModuleCount} graph modules); ` +
        `${result.exceptionCount} exact legacy edges remain.\n`,
    );
}


if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url))
    await main();
