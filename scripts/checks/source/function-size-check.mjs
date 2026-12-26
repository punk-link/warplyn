import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { analyzeFunctionSizes } from "./function-size.mjs";
import { getSourceChangeComparison } from "../../verification/source-change-comparison.mjs";


const roots = ["packages/shared/src", "packages/shared/tests", "packages/server/src", "packages/server/tests", "packages/server/test-support",
    "packages/ai-evaluation/src", "packages/ai-evaluation/tests", "packages/web/src", "packages/web/tests",
    "packages/electron/src", "packages/electron/tests", "scripts"];
const sourcePattern = /\.(?:[cm]?js|jsx|tsx?)$/u;
const reviewLines = 40;
const reviewStatements = 20;
const maximumLines = 60;
const maximumStatements = 25;
const failuresOnly = process.argv.includes("--failures-only");
const nullCharacter = String.fromCharCode(0);


function git(args, options = {}) {
    return execFileSync("git", args, { maxBuffer: 64 * 1024 * 1024, ...options });
}


function baselineFunctions(revision) {
    const paths = git(["ls-tree", "-r", "--name-only", "-z", revision, "--", ...roots]).toString().split(nullCharacter)
        .filter((path) => sourcePattern.test(path));
    const objects = git(["cat-file", "--batch"], { input: paths.map((path) => `${revision}:${path}\n`).join("") });
    const functions = [];
    let offset = 0;
    for (const path of paths) {
        const end = objects.indexOf(10, offset);
        const header = objects.subarray(offset, end).toString();
        const size = Number(header.split(" ")[2]);
        if (!Number.isSafeInteger(size))
            throw new Error(`Cannot read function-size baseline: ${path}`);

        const text = objects.subarray(end + 1, end + 1 + size).toString();
        functions.push(...analyzeFunctionSizes(path, text));
        offset = end + size + 2;
    }

    return functions;
}


function findBaseline(current, previous, relocated) {
    const exact = previous.filter((candidate) => candidate.path === current.path && candidate.name === current.name);
    if (exact.length === 1 && current.name !== "<anonymous>")
        return exact[0];

    const unchanged = relocated.find((candidate) => candidate.fingerprint === current.fingerprint);
    if (unchanged)
        return unchanged;

    const moved = relocated.filter((candidate) => candidate.name === current.name);

    return moved.length === 1 && current.name !== "<anonymous>" ? moved[0] : undefined;
}


function severity(current, baseline) {
    const oversized = current.lines > maximumLines || current.statements > maximumStatements;
    const enlarged = !baseline || baseline.fingerprint !== current.fingerprint &&
        (current.statements > baseline.statements || baseline.lines <= maximumLines && current.lines > maximumLines);

    return oversized && enlarged ? "FAIL" : "REVIEW";
}


function report(functions, previous) {
    let failures = 0;
    let reviews = 0;
    const present = new Set(functions.map((entry) => `${entry.path}${nullCharacter}${entry.name}`));
    const relocated = previous.filter((entry) => !present.has(`${entry.path}${nullCharacter}${entry.name}`));
    for (const current of functions) {
        if (current.lines < reviewLines && current.statements < reviewStatements)
            continue;

        const baseline = findBaseline(current, previous, relocated);
        const level = severity(current, baseline);
        if (level === "FAIL")
            failures++;
        else
            reviews++;

        if (!failuresOnly || level === "FAIL")
            console.log(`${level} ${current.path}:${current.line} ${current.name}: ${current.lines} body lines, ${current.statements} statements`);

        if (level === "FAIL" && baseline)
            console.log(`  Baseline: ${baseline.lines} body lines, ${baseline.statements} statements`);
    }

    console.log(
        `Function size: ${failures} new/enlarged violations; ${reviews} review cases. ` +
        `Limits: ${maximumLines} body lines, ${maximumStatements} statements.`
    );

    return failures === 0;
}


const comparison = getSourceChangeComparison(...process.argv.slice(2).filter((argument) => argument !== "--failures-only"));
const refs = comparison.revision.split("...");
const revision = refs.length === 2 ? git(["merge-base", ...refs]).toString().trim() : refs[0];
console.log(`Function-size comparison: ${comparison.description}`);
const previous = baselineFunctions(revision);
const paths = git(["ls-files", "--cached", "--others", "--exclude-standard", "-z", "--", ...roots]).toString().split(nullCharacter);
const functions = [...new Set(paths)].filter((path) => sourcePattern.test(path) && existsSync(path))
    .flatMap((path) => analyzeFunctionSizes(path, readFileSync(path, "utf8")));
process.exitCode = report(functions, previous) ? 0 : 1;
