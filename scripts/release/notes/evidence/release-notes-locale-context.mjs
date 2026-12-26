import ts from "typescript";


const localePath = /^(packages\/(?:web\/src\/i18n|shared\/src\/application\/desktop)\/locales\/[^/]+)\/.+\.ts$/;


export function compactLocaleChanges(changes, readBefore, readAfter) {
    const catalogs = new Map();
    const retained = [];
    for (const change of changes)
        if (!addCatalogChange(catalogs, change, readBefore, readAfter))
            retained.push(change);

    for (const [path, catalog] of catalogs) {
        const summary = catalogSummary(catalog);
        retained.push(
            {
                path,
                sourcePaths: catalog.paths,
                workingTree: catalog.workingTree,
                patch: JSON.stringify({ paths: catalog.paths, ...summary })
            }
        );
    }

    return retained;
}


function addCatalogChange(catalogs, change, readBefore, readAfter) {
    const match = localePath.exec(change.path);
    if (!match)
        return false;

    const before = literalMessages(readBefore(change.path));
    const after = literalMessages(readAfter(change.path));
    if (!before || !after)
        return false;

    const catalog = catalogs.get(match[1]) || { before: new Map(), after: new Map(), paths: [], workingTree: false };
    catalog.paths.push(change.path);
    catalog.workingTree ||= Boolean(change.workingTree || change.uncommittedPatch);
    for (const [key, value] of before)
        catalog.before.set(key, value);

    for (const [key, value] of after)
        catalog.after.set(key, value);

    catalogs.set(match[1], catalog);

    return true;
}


function catalogSummary(catalog) {
    const messages = [];
    let unchanged = 0;
    for (const key of new Set([...catalog.before.keys(), ...catalog.after.keys()])) {
        const before = catalog.before.get(key);
        const after = catalog.after.get(key);
        if (before === after)
            unchanged++;
        else
            messages.push({ key, before, after });
    }

    return { unchanged, messages };
}


function literalMessages(content) {
    if (!content)
        return new Map();

    const source = ts.createSourceFile("catalog.ts", content, ts.ScriptTarget.Latest, true);
    if (source.parseDiagnostics.length || !source.statements.every(literalCatalogStatement))
        return null;

    const messages = new Map();
    let unsupported = false;


    function visit(node) {
        if (ts.isObjectLiteralExpression(node))
            for (const property of node.properties) {
                const entry = catalogProperty(property);
                if (!entry || messages.has(entry.key)) {
                    unsupported = true;
                    continue;
                }

                messages.set(entry.key, entry.value);
            }

        ts.forEachChild(node, visit);
    }


    visit(source);

    return unsupported || !messages.size ? null : messages;
}


function catalogProperty(property) {
    const value = ts.isPropertyAssignment(property) ? literalText(property.initializer) : undefined;
    if (!ts.isPropertyAssignment(property) || !ts.isStringLiteral(property.name) || value === undefined)
        return undefined;

    return { key: property.name.text, value };
}


function literalCatalogStatement(statement) {
    if (ts.isImportDeclaration(statement) && statement.importClause?.isTypeOnly)
        return true;

    if (!ts.isVariableStatement(statement))
        return false;

    return statement.declarationList.declarations.every(
        (declaration) => {
            const value = unwrappedInitializer(declaration.initializer);
            return value && ts.isObjectLiteralExpression(value);
        }
    );
}


function unwrappedInitializer(initializer) {
    let value = initializer;
    while (value && (ts.isSatisfiesExpression(value) || ts.isAsExpression(value) || ts.isParenthesizedExpression(value)))
        value = value.expression;

    return value;
}


function literalText(node) {
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node))
        return node.text;

    if (ts.isParenthesizedExpression(node))
        return literalText(node.expression);

    if (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.PlusToken) {
        const left = literalText(node.left);
        const right = literalText(node.right);
        if (left !== undefined && right !== undefined)
            return left + right;
    }

    return undefined;
}
