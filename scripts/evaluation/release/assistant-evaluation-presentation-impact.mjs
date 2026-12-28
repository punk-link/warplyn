import ts from "typescript";


const settingsPaths = new Set(
    [
        "packages/shared/src/settings/settings.ts",
        "packages/server/src/application/settings/application-settings-normalizers.ts",
        "packages/server/src/application/settings/contracts/general-settings-normalizer.ts"
    ]
);
const whitespacePattern = /\s+/gu;
const normalizer = 'typeof candidate.showProposalDiffStripes === "boolean" ? candidate.showProposalDiffStripes : false';
const validation = 'candidate.showProposalDiffStripes !== undefined && typeof candidate.showProposalDiffStripes !== "boolean"';


function unwrapped(node) {
    return ts.isParenthesizedExpression(node) ? unwrapped(node.expression) : node;
}


function expressionText(node, source, printer) {
    return printer.printNode(ts.EmitHint.Unspecified, unwrapped(node), source).replace(whitespacePattern, "");
}


function owningFunction(node) {
    let parent = node.parent;
    while (parent && !ts.isFunctionDeclaration(parent))
        parent = parent.parent;

    return parent?.name?.text;
}


function isPresentationProperty(node, source, printer) {
    if (node.name?.getText(source) !== "showProposalDiffStripes")
        return false;

    if (ts.isPropertySignature(node))
        return node.parent.name?.text === "GeneralSettings" && node.type?.kind === ts.SyntaxKind.BooleanKeyword;

    if (!ts.isPropertyAssignment(node))
        return false;

    if (node.parent.parent.name?.text === "defaultGeneralSettings")
        return [ts.SyntaxKind.FalseKeyword, ts.SyntaxKind.TrueKeyword].includes(node.initializer.kind);

    return owningFunction(node) === "prepareGeneralSettings" &&
        expressionText(node.initializer, source, printer) === normalizer.replace(whitespacePattern, "");
}


function sourceTokens(content) {
    const source = ts.createSourceFile("neutral-settings.ts", content, ts.ScriptTarget.Latest, true);
    const tokens = [];
    const collect = (node) => {
        const children = node.getChildren(source);
        if (!children.length)
            tokens.push([node.kind, node.getText(source)]);
        else
            children.forEach(collect);
    };
    collect(source);

    return JSON.stringify(tokens);
}


function presentationNeutralSource(content) {
    const source = ts.createSourceFile("settings.ts", content, ts.ScriptTarget.Latest, true);
    if (source.parseDiagnostics.length)
        return undefined;

    const printer = ts.createPrinter({ removeComments: true });
    const validationText = validation.replace(whitespacePattern, "");
    const result = ts.transform(
        source,
        [
            (context) => {
                const visit = (node) => {
                    if (isPresentationProperty(node, source, printer))
                        return undefined;

                    if (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.BarBarToken &&
                owningFunction(node) === "hasInvalidGeneralPreferences") {
                        if (expressionText(node.left, source, printer) === validationText)
                            return ts.visitNode(node.right, visit);

                        if (expressionText(node.right, source, printer) === validationText)
                            return ts.visitNode(node.left, visit);
                    }

                    return ts.visitEachChild(node, visit, context);
                };
                return (root) => ts.visitNode(root, visit);
            }
        ]
    );
    try {
        return sourceTokens(printer.printFile(result.transformed[0]));
    } finally {
        result.dispose();
    }
}


export function isPresentationOnlySettingsChange(path, readers) {
    if (!settingsPaths.has(path))
        return false;

    try {
        const before = presentationNeutralSource(readers.before());
        const after = presentationNeutralSource(readers.after());
        return before !== undefined && before === after;
    } catch {
        return false;
    }
}
