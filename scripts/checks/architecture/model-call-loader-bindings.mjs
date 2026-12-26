import ts from "typescript";


function collectLoaderBindings(sourceFile, namedImports, namespaceImports) {
    function visit(node) {
        collectLoaderDeclaration(node, namedImports, namespaceImports);
        ts.forEachChild(node, visit);
    }


    visit(sourceFile);
}


function collectLoaderDeclaration(node, namedImports, namespaceImports) {
    if (!ts.isVariableDeclaration(node) || !node.initializer)
        return;

    const initializer = unwrapLoaderExpression(node.initializer);
    if (!ts.isCallExpression(initializer) || !isAiModuleLoader(initializer))
        return;

    if (ts.isIdentifier(node.name))
        namespaceImports.add(node.name.text);
    else if (ts.isObjectBindingPattern(node.name))
        collectDestructuredImports(node.name, namedImports);
}


function collectDestructuredImports(binding, namedImports) {
    for (const element of binding.elements) {
        if (element.dotDotDotToken || !ts.isIdentifier(element.name))
            continue;

        const importedName = element.propertyName && ts.isIdentifier(element.propertyName)
            ? element.propertyName.text : element.name.text;
        namedImports.set(element.name.text, importedName);
    }
}


function unwrapLoaderExpression(node) {
    if (ts.isAwaitExpression(node) || ts.isParenthesizedExpression(node))
        return unwrapLoaderExpression(node.expression);

    return node;
}


function isAiModuleLoader(node) {
    return node.arguments.length === 1 && ts.isStringLiteral(node.arguments[0]) && node.arguments[0].text === "ai" &&
        (node.expression.kind === ts.SyntaxKind.ImportKeyword || ts.isIdentifier(node.expression) && node.expression.text === "require");
}


export { collectLoaderBindings };
