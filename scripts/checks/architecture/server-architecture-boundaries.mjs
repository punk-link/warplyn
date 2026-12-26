import { getUnknownExternalImportViolations, isProductionSource } from "./server-external-imports.mjs";
import { validateExceptions, violationKey, inspectExceptedViolations } from "./server-architecture-exceptions.mjs";
import { spawnSync } from "node:child_process";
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
const inputGlob = "packages/server/src/**/*.{ts,tsx,mts,cts,js,jsx,mjs,cjs}";
const privateFeatureImportRule = "server-feature-imports-only-public-contracts";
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
const applicationFeaturePathPattern = /^packages\/server\/src\/application\/([^/]+)\//u;
const featureOwnerPathPattern = /^packages\/server\/src\/(?:application|infrastructure)\/([^/]+)\//u;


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
            if (!isPrivateCrossFeatureImport(module.source, target, fromFeature, featureNames))
                continue;

            violations.push({ rule: { name: privateFeatureImportRule }, from: module.source, to: target });
        }
    }

    return violations;
}


function isPrivateCrossFeatureImport(source, target, fromFeature, featureNames) {
    const toFeature = typeof target === "string" ? getFeatureOwner(target, featureNames) : undefined;
    return toFeature && fromFeature !== toFeature && !isPublicFeatureContract(target, toFeature) &&
        !isCoveredByConfiguredRule(source, target);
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
