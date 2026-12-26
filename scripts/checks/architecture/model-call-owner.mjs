import ts from "typescript";


export function getCallOwner(node, sourceFile) {
    for (let current = node.parent; current && current !== sourceFile; current = current.parent) {
        const owner = getDeclarationOwner(current);
        if (owner)
            return owner;
    }

    return "module";
}


function getDeclarationOwner(node) {
    if (ts.isMethodDeclaration(node)) {
        const className = ts.isClassLike(node.parent) && node.parent.name ? node.parent.name.text : "module";
        return `${className}.${getDeclarationName(node.name)}`;
    }

    if (ts.isFunctionDeclaration(node) && node.name)
        return node.name.text;

    if (isNamedFunctionVariable(node))
        return node.name.text;

    return undefined;
}


function isNamedFunctionVariable(node) {
    return ts.isVariableDeclaration(node) && node.initializer &&
        (ts.isArrowFunction(node.initializer) || ts.isFunctionExpression(node.initializer)) && ts.isIdentifier(node.name);
}


function getDeclarationName(name) {
    if (ts.isIdentifier(name))
        return name.text;

    if (ts.isStringLiteral(name) || ts.isNumericLiteral(name))
        return name.text;

    return "computed";
}
