import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join, posix, relative } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { isSourceFile } from "../source/source-file-policy.mjs";


const root = join(dirname(fileURLToPath(import.meta.url)), "../../..");
const testingExports = new Set(
    Object.keys(JSON.parse(readFileSync(join(root, "packages/server/package.json"), "utf8")).exports)
        .filter((key) => key.startsWith("./testing/")).map((key) => `@skladno/server/${key.slice(2)}`)
);
const testFilenamePattern = /\.(?:test(?:-utils|-fixture)?|spec)\.(?:[cm]?[jt]s|[jt]sx)$/u;


function imports(source) {
    const specifiers = [];


    function visit(node) {
        if ((ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier)
            specifiers.push(node.moduleSpecifier.text);
        else if (isModuleLoaderCall(node))
            specifiers.push(ts.isStringLiteral(node.arguments[0]) ? node.arguments[0].text : "<computed>");
        else if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument))
            specifiers.push(node.argument.literal.text);

        ts.forEachChild(node, visit);
    }


    visit(source);

    return specifiers;
}


function isModuleLoaderCall(node) {
    return ts.isCallExpression(node) &&
        (node.expression.kind === ts.SyntaxKind.ImportKeyword || node.expression.getText() === "require");
}


function isPrivateServerImport(resolved, specifier) {
    return resolved.startsWith("packages/server/") || specifier.startsWith("#server/") ||
        specifier.startsWith("@skladno/server") && !testingExports.has(specifier) || specifier === "<computed>";
}


function isDevelopmentImport(resolved, specifier) {
    const packagesTestsSupportPattern = /^packages\/[^/]+\/(?:tests|test-support)\//u;
    return packagesTestsSupportPattern.test(resolved) || resolved.startsWith("packages/ai-evaluation/") ||
        specifier.startsWith("@skladno/ai-evaluation") || specifier.startsWith("@skladno/server/testing/");
}


export function evaluationBoundaryViolations(path, text) {
    const errors = [];
    const packagesSrcPattern = /^packages\/[^/]+\/src\//u;
    if (packagesSrcPattern.test(path) && testFilenamePattern.test(path))
        errors.push(`${path}: package tests and test-local helpers must live in tests.`);

    const evaluation = path.startsWith("packages/ai-evaluation/src/");
    const production = isProductionPackageSource(path, evaluation);
    for (const specifier of imports(ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true))) {
        const resolved = specifier.startsWith(".") ? posix.normalize(posix.join(posix.dirname(path), specifier)) : specifier;
        errors.push(...importPolicyErrors(path, specifier, resolved, evaluation, production));
    }

    return errors;
}


function importPolicyErrors(path, specifier, resolved, evaluation, production) {
    const errors = [];
    if (evaluation && isPrivateServerImport(resolved, specifier))
        errors.push(`${path}: evaluation must use a declared server testing port: ${specifier}`);

    if (production && isDevelopmentImport(resolved, specifier))
        errors.push(`${path}: production code cannot import development tooling: ${specifier}`);

    return errors;
}


function isProductionPackageSource(path, evaluation) {
    const packagesSrcPattern = /^packages\/[^/]+\/src\//u;
    return packagesSrcPattern.test(path) && !evaluation && !testFilenamePattern.test(path);
}


export function collectPackageSources(directory) {
    return readdirSync(directory, { withFileTypes: true }).flatMap(
        (entry) => {
            const path = join(directory, entry.name);
            if (entry.isDirectory())
                return collectPackageSources(path);

            return isSourceFile(entry.name) ? [path] : [];
        }
    );
}


function main() {
    const directories = readdirSync(join(root, "packages"), { withFileTypes: true })
        .filter((entry) => entry.isDirectory() && existsSync(join(root, "packages", entry.name, "src")))
        .map((entry) => `packages/${entry.name}/src`);
    const errors = directories.flatMap(
        (directory) =>
            collectPackageSources(join(root, directory)).flatMap(
                (path) => evaluationBoundaryViolations(
                    relative(root, path).replaceAll("\\", "/"),
                    readFileSync(path, "utf8")
                )
            )
    );
    const server = JSON.parse(readFileSync(join(root, "packages/server/package.json"), "utf8"));
    if (server.dependencies?.["@skladno/ai-evaluation"])
        errors.push("The production server cannot depend on AI evaluation.");

    if (existsSync(join(root, "packages/server/src/test-support")))
        errors.push("Server fixtures must live outside production src.");

    errors.forEach((error) => console.error(error));
    console.log(`Evaluation boundaries: ${errors.length} violation(s).`);
    process.exitCode = errors.length ? 1 : 0;
}


if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1])
    main();
