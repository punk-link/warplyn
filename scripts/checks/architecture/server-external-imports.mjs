import { builtinModules } from "node:module";
import { isSourceFile } from "../source/source-file-policy.mjs";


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


const testSourceFilenamePattern = /\.test(?:-utils)?\.(?:[cm]?[jt]s|[jt]sx)$/u;


function isProductionSource(sourcePath) {
    return sourcePath.startsWith("packages/server/src/") &&
        isSourceFile(sourcePath) &&
        !sourcePath.includes("/test-support/") &&
        !testSourceFilenamePattern.test(sourcePath);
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

        violations.push(...unknownModuleDependencies(module));
    }

    return violations;
}


function unknownModuleDependencies(module) {
    return (module.dependencies ?? []).filter(isUnknownExternalDependency).map(
        (dependency) => ({ rule: { name: providerImportRule }, from: module.source, to: dependency.resolved })
    );
}


function isUnknownExternalDependency(dependency) {
    const packageName = getPackageName(dependency.module);
    const isBuiltin = packageName && [...nodeBuiltins].some((name) => packageName === name || packageName.startsWith(`${name}/`));
    return isExternalResolvedPath(dependency.resolved) && packageName && !isBuiltin && !safeExternalPackages.has(packageName);
}


export { getUnknownExternalImportViolations, isProductionSource };
