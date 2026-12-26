import { readFile } from "node:fs/promises";
import { relative } from "node:path";
import process from "node:process";
import ts from "typescript";
import { repositorySourceFiles } from "./repository-source-files.mjs";
import { isTestBody, isTestFile } from "./test-source-policy.mjs";


const root = process.cwd();
const reviewThreshold = 10;
const failureThreshold = 16;
const fileReviewThreshold = 300;
const fileFailureThreshold = 350;
const fileLengthExclusions = new Set(["packages/web/src/i18n/messages.ts"]);
const failuresOnly = process.argv.includes("--failures-only");
const logicalOperatorKinds = new Set(
    [
        ts.SyntaxKind.AmpersandAmpersandToken, ts.SyntaxKind.BarBarToken, ts.SyntaxKind.QuestionQuestionToken
    ]
);


function functionName(node) {
    if (node.name)
        return node.name.getText();

    if (ts.isMethodDeclaration(node) || ts.isPropertyDeclaration(node))
        return node.name.getText();

    return "<anonymous>";
}


function scoreFunction(node, sourceFile) {
    let score = 0;


    function visit(current, nesting) {
        if (current !== node && ts.isFunctionLike(current))
            return;

        const isElseIf = isElseIfBranch(current);
        const structural = isStructuralBranch(current);
        const nextNesting = structural || ts.isIfStatement(current) ? nesting + 1 : nesting;

        if (structural)
            score += 1 + nesting;

        if (ts.isIfStatement(current))
            score += conditionalBranchScore(current, nesting, isElseIf);

        if (isLogicalSequenceStart(current))
            score += 1;

        ts.forEachChild(current, (child) => visit(child, nextNesting));
    }


    visit(node.body ?? node, 0);

    return { score, line: sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile)).line + 1 };
}


function conditionalBranchScore(node, nesting, isElseIf) {
    const branch = isElseIf ? 1 : 1 + nesting;
    const hasElse = node.elseStatement && !ts.isIfStatement(node.elseStatement);
    return branch + (hasElse ? 1 : 0);
}


function isElseIfBranch(node) {
    return ts.isIfStatement(node) && ts.isIfStatement(node.parent) && node.parent.elseStatement === node;
}


function isStructuralBranch(node) {
    return ts.isForStatement(node) || ts.isForInStatement(node) || ts.isForOfStatement(node) ||
        ts.isWhileStatement(node) || ts.isDoStatement(node) || ts.isCatchClause(node) ||
        ts.isConditionalExpression(node) || ts.isSwitchStatement(node);
}


function isLogicalSequenceStart(node) {
    return ts.isBinaryExpression(node) && logicalOperatorKinds.has(node.operatorToken.kind) &&
        (!ts.isBinaryExpression(node.parent) || node.parent.operatorToken.kind !== node.operatorToken.kind);
}


async function main() {
    const files = repositorySourceFiles();
    console.log(`Complexity source scope: ${files.length} Git-tracked and nonignored untracked JS/TS files across the repository.`);
    const violations = [];
    const longFiles = [];

    for (const path of files) {
        const analysis = await analyzeSourceFile(path);
        violations.push(...analysis.functions);
        if (!isTestFile(path) && !fileLengthExclusions.has(analysis.path) && analysis.lineCount >= fileReviewThreshold)
            longFiles.push({ path: analysis.path, lineCount: analysis.lineCount });
    }

    reportFunctionComplexity(violations);
    reportFileLengths(longFiles);
}


async function analyzeSourceFile(path) {
    const functions = [];
    const content = await readFile(path, "utf8");
    const newlineSeparatorPattern = /\r\n|\r|\n/;
    const trailingNewlinePattern = /(\r\n|\r|\n)$/;
    const lineCount = content === "" ? 0 : content.split(newlineSeparatorPattern).length - (trailingNewlinePattern.test(content) ? 1 : 0);
    const relativePath = relative(root, path).replaceAll("\\", "/");
    const sourceFile = ts.createSourceFile(
        path,
        content,
        ts.ScriptTarget.Latest,
        true,
        path.endsWith(".tsx") || path.endsWith(".jsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS
    );


    function inspect(node) {
        if (ts.isFunctionLike(node) && node.body && !isTestBody(node)) {
            const { score, line } = scoreFunction(node, sourceFile);
            if (score >= reviewThreshold)
                functions.push({ path: relative(root, path).replaceAll("\\", "/"), line, name: functionName(node), score });
        }

        ts.forEachChild(node, inspect);
    }


    inspect(sourceFile);

    return { path: relativePath, lineCount, functions };
}


function reportFunctionComplexity(violations) {
    violations.sort((left, right) => right.score - left.score || left.path.localeCompare(right.path));
    for (const violation of violations.filter(({ score }) => !failuresOnly || score >= failureThreshold))
        console.log(`${violation.path}:${violation.line} ${violation.name} ${violation.score}`);

    const failures = violations.filter(({ score }) => score >= failureThreshold);
    const reviewOnly = violations.length - failures.length;
    console.log(
        failuresOnly
            ? `${failures.length} function(s) above the complexity ceiling of ${failureThreshold - 1}`
            : `${failures.length} function(s) above the complexity ceiling of ${failureThreshold - 1}; ` +
            `${reviewOnly} additional function(s) in the review range ${reviewThreshold}-${failureThreshold - 1}`,
    );
    if (failures.length)
        process.exitCode = 1;
}


function reportFileLengths(longFiles) {
    longFiles.sort((left, right) => right.lineCount - left.lineCount || left.path.localeCompare(right.path));
    for (const file of longFiles.filter(({ lineCount }) => !failuresOnly || lineCount >= fileFailureThreshold)) {
        const level = file.lineCount >= fileFailureThreshold ? "FAIL" : "WARN";
        console.log(`${level} ${file.path} ${file.lineCount} lines`);
    }

    const oversizedFiles = longFiles.filter(({ lineCount }) => lineCount >= fileFailureThreshold);
    console.log(
        failuresOnly
            ? `${oversizedFiles.length} file(s) at or above ${fileFailureThreshold} lines`
            : `${oversizedFiles.length} file(s) at or above ${fileFailureThreshold} lines; ` +
            `${longFiles.length - oversizedFiles.length} additional file(s) in the review range ${fileReviewThreshold}-${fileFailureThreshold - 1}`,
    );
    if (oversizedFiles.length)
        process.exitCode = 1;
}


await main();
