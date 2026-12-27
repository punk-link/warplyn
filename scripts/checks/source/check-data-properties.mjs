import { execFileSync } from "node:child_process";
import { ESLint } from "eslint";
import { existsSync, readFileSync } from "node:fs";
import { relative, resolve, sep } from "node:path";
import tseslint from "typescript-eslint";

import projectStyle from "../../../eslint-rules/project-style.mjs";
import { getDataPropertyChangeScope } from "./data-property-change-scope.mjs";
import { getSourceChangeComparison } from "../../verification/source-change-comparison.mjs";
import { isTypescriptFile } from "./source-file-policy.mjs";


const root = process.cwd();
const allMode = process.argv.includes("--all");
const argumentsWithoutMode = process.argv.slice(2).filter((argument) => argument !== "--all");
const [baseArgument, headArgument] = argumentsWithoutMode;
const comparison = allMode ? undefined : getSourceChangeComparison(baseArgument, headArgument);
console.log(`Data-property comparison: ${comparison?.description ?? "all source files"}`);
const sourcePattern = "packages/*/{src,tests,test-support}/**/*.{ts,tsx,mts,cts}";
const hunkPattern = /^@@ -\d+(?:,\d+)? \+(\d+)(?:,(\d+))? @@/u;
const lineBreakPattern = /\r?\n/u;
const sourcePathPattern = /^packages\/[^/]+\/(?:src|tests|test-support)\/.+\.(?:[cm]?ts|tsx)$/u;
const nullCharacter = String.fromCharCode(0);
const changedLines = allMode ? undefined : getChangedLines();


function runGit(args) {
    return execFileSync("git", args, { cwd: root, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
}


function getChangedLines() {
    const diff = runGit(["diff", "--no-ext-diff", "--unified=0", comparison.revision, "--", "packages"]);
    const linesByPath = readTrackedLines(diff);
    addUntrackedLines(linesByPath);

    return linesByPath;
}


function readTrackedLines(diff) {
    const linesByPath = new Map();
    let path = "";
    let currentLine = 0;


    function addRange(start, count) {
        const lines = linesByPath.get(path) ?? new Set();
        const firstLine = Math.max(1, start);
        const lastLine = Math.max(firstLine, start + count - 1);
        for (let line = firstLine; line <= lastLine; line++)
            lines.add(line);

        linesByPath.set(path, lines);
    }


    function readDiffHeader(line) {
        if (line.startsWith("+++ b/")) {
            path = line.slice(6).replaceAll("/", sep);
            return true;
        }

        const hunk = hunkPattern.exec(line);
        if (hunk) {
            currentLine = Number(hunk[1]);
            const count = Number(hunk[2] ?? 1);
            if (count === 0)
                addRange(currentLine, 0);

            return true;
        }

        return false;
    }


    for (const line of diff.split(lineBreakPattern)) {
        if (readDiffHeader(line))
            continue;

        if (line.startsWith("+") && !line.startsWith("+++")) {
            addRange(currentLine, 1);
            currentLine++;
            continue;
        }

        if (!line.startsWith("-"))
            currentLine++;
    }

    return linesByPath;
}


function addUntrackedLines(linesByPath) {
    for (const untrackedPath of runGit(["ls-files", "--others", "--exclude-standard", "-z"]).split(nullCharacter).filter(Boolean)) {
        if (!untrackedPath.startsWith("packages/") || !isTypescriptFile(untrackedPath))
            continue;

        const path = untrackedPath.replaceAll("/", sep);
        const lines = readFileSync(resolve(root, path), "utf8").split(lineBreakPattern).length;
        const changed = linesByPath.get(path) ?? new Set();
        for (let line = 1; line <= lines; line++)
            changed.add(line);

        linesByPath.set(path, changed);
    }
}


function declarationWasChanged(changed, message) {
    if (!changed)
        return false;

    const firstLine = message.line ?? 1;
    const lastLine = message.endLine ?? firstLine;
    for (let line = firstLine; line <= lastLine; line++) {
        if (changed.has(line))
            return true;
    }

    return false;
}


async function findChangedViolations() {
    const paths = allMode ? [sourcePattern] : [...changedLines.keys()].filter(
        (path) =>
            sourcePathPattern.test(path.replaceAll(sep, "/")) && existsSync(resolve(root, path))
    );
    if (paths.length === 0)
        return [];

    const eslint = new ESLint(
        {
            overrideConfig: [
                {
                    files: [sourcePattern],
                    languageOptions: {
                        parser: tseslint.parser,
                        parserOptions: {
                            projectService: true,
                            tsconfigRootDir: root,
                        },
                    },
                    plugins: { "project-style": projectStyle },
                    rules: { "project-style/max-data-properties": "error" },
                }
            ],
        }
    );
    const results = await eslint.lintFiles(paths);
    const violations = [];

    for (const result of results) {
        const path = relative(root, result.filePath).replaceAll("/", sep);
        const changed = changedLines?.get(path);
        const scope = changed && getDataPropertyChangeScope(path, readFileSync(result.filePath, "utf8"), changed);
        violations.push(...changedDataPropertyMessages(result.messages, scope, path));
    }

    return violations;
}


function changedDataPropertyMessages(messages, scope, path) {
    return messages.filter(
        (message) => message.ruleId === "project-style/max-data-properties" && (allMode || declarationWasChanged(scope, message))
    ).map((message) => ({ path, line: message.line, message: message.message }));
}


const violations = await findChangedViolations();
if (violations.length > 0) {
    const scope = allMode ? "TypeScript data shapes" : "Changed TypeScript data shapes";
    console.error(`${scope} must have 20 or fewer data properties; split coherent responsibilities.`);
    for (const violation of violations)
        console.error(`${violation.path}:${violation.line} ${violation.message}`);

    process.exitCode = 1;
} else {
    const scope = allMode ? "All" : "Changed";
    console.log(`${scope} TypeScript data shapes meet the 20-property limit.`);
}
