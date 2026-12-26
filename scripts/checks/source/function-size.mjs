import { createHash } from "node:crypto";
import ts from "typescript";


function isTestBody(node) {
    const call = node.parent;
    if (!ts.isCallExpression(call) || !call.arguments.includes(node))
        return false;

    const registration = call.expression.getText();

    const describeSkipTodoPattern = /^(?:test|it|describe)(?:\.(?:only|skip|todo))?$/u;

    return describeSkipTodoPattern.test(registration);
}


function identity(node) {
    const names = [];
    for (let owner = node; owner; owner = owner.parent) {
        if (owner.name) {
            names.unshift(owner.name.getText());
        } else if (ts.isFunctionLike(owner) && ts.isCallExpression(owner.parent)) {
            const call = owner.parent;
            const title = ts.isStringLiteral(call.arguments[0]) ? call.arguments[0].text : "";
            names.unshift(`${call.expression.getText()}:${title}:${call.arguments.indexOf(owner)}`);
        }
    }

    return names.join(".") || "<anonymous>";
}


function measure(node, source) {
    const lines = new Set();
    const tokens = [];
    const textLines = source.text.split("\n");
    let statements = 0;


    function visit(current) {
        if (current !== node.body && ts.isFunctionLike(current)) {
            if (ts.isFunctionDeclaration(current))
                statements++;

            lines.add(source.getLineAndCharacterOfPosition(current.getStart(source)).line);
            tokens.push(`nested:${current.kind}:${current.name?.getText(source) ?? ""}`);

            return;
        }

        if (ts.isVariableDeclaration(current) || ts.isStatement(current) &&
            !ts.isBlock(current) && !ts.isVariableStatement(current) && !ts.isEmptyStatement(current))
            statements++;

        const children = current.getChildren(source);
        if (children.length) {
            children.forEach(visit);
            return;
        }

        recordLeafToken(current);
    }


    function recordLeafToken(current) {
        if (!current.getText(source).trim())
            return;

        const first = source.getLineAndCharacterOfPosition(current.getStart(source)).line;
        const last = source.getLineAndCharacterOfPosition(current.getEnd()).line;
        for (let line = first; line <= last; line++)
            if (textLines[line]?.trim())
                lines.add(line);

        tokens.push(`${current.kind}:${current.getText(source)}`);
    }


    visit(node.body);

    return { lines: lines.size, statements, fingerprint: createHash("sha256").update(tokens.join("\n")).digest("hex") };
}


export function analyzeFunctionSizes(path, text) {
    const source = ts.createSourceFile(path, text.replaceAll("\r\n", "\n"), ts.ScriptTarget.Latest, true);
    const functions = [];
    const occurrences = new Map();


    function visit(node) {
        if (ts.isFunctionLike(node) && node.body && !isTestBody(node)) {
            const line = source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1;
            const name = identity(node);
            const occurrence = (occurrences.get(name) ?? 0) + 1;
            occurrences.set(name, occurrence);
            functions.push({ path, name: `${name}#${occurrence}`, line, ...measure(node, source) });
        }

        ts.forEachChild(node, visit);
    }


    visit(source);

    return functions;
}
