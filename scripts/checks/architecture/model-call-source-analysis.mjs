import { collectLoaderBindings } from "./model-call-loader-bindings.mjs";
import { getCallOwner } from "./model-call-owner.mjs";

import { builtinModules } from "node:module";


import ts from "typescript";

const modelCallNames = new Set(
    [
        "embed",
        "embedMany",
        "generateImage",
        "generateObject",
        "generateSpeech",
        "generateText",
        "generateVideo",
        "rerank",
        "speak",
        "streamObject",
        "streamText",
        "transcribe",
        "transcribeMany"
    ]
);


const nodeProtocolPrefixPattern = /^node:/u;


const modelCallPrefixPattern = /^(?:generate|stream|embed|rerank|transcribe|speak)(?:[A-Z]|$)/u;


const lowLevelModelMethodPattern = /^do(?:Generate|Stream|Embed|Rerank|Transcribe|Speak)(?:Image|Video)?$/u;


const agentConstructorNamePattern = /(?:^|\w)Agent$/u;


const builtinNames = new Set(builtinModules.flatMap((name) => [name, name.replace(nodeProtocolPrefixPattern, "")]));


function collectSourceModelCallSites(sourceFile, sourcePath) {
    const { namedImports, namespaceImports } = collectAiImports(sourceFile);
    collectLoaderBindings(sourceFile, namedImports, namespaceImports);

    const agentConstructors = getImportedAgentConstructors(namedImports);
    const agentVariables = findCreatedAgentVariables(sourceFile, namedImports, namespaceImports, agentConstructors);
    const counts = new Map();
    const sites = [];


    function addSite(node, invocation) {
        const owner = getCallOwner(node, sourceFile);
        const counterKey = `${owner}:${invocation}`;
        const occurrence = (counts.get(counterKey) ?? 0) + 1;
        counts.set(counterKey, occurrence);
        sites.push(`${sourcePath}#${owner}:${invocation}[${occurrence}]`);
    }


    function visit(node) {
        if (ts.isCallExpression(node)) {
            const directName = getImportedName(node.expression, namedImports, namespaceImports);
            if (directName && isModelCallName(directName))
                addSite(node, directName);

            const agentMethod = getAgentMethodCall(node, agentVariables);
            if (agentMethod)
                addSite(node, agentMethod);

            const lowLevelModelMethod = getLowLevelModelMethod(node.expression);
            if (lowLevelModelMethod)
                addSite(node, lowLevelModelMethod);
        }

        ts.forEachChild(node, visit);
    }


    visit(sourceFile);

    return sites;
}


function collectAiImports(sourceFile) {
    const namedImports = new Map();
    const namespaceImports = new Set();
    for (const statement of sourceFile.statements) {
        if (!ts.isImportDeclaration(statement) || !ts.isStringLiteral(statement.moduleSpecifier) ||
            getPackageName(statement.moduleSpecifier.text) !== "ai")
            continue;

        collectImportBindings(statement.importClause?.namedBindings, namedImports, namespaceImports);
    }

    return { namedImports, namespaceImports };
}


function collectImportBindings(bindings, namedImports, namespaceImports) {
    if (!bindings)
        return;

    if (ts.isNamedImports(bindings)) {
        for (const element of bindings.elements)
            namedImports.set(element.name.text, element.propertyName?.text ?? element.name.text);

        return;
    }

    if (ts.isNamespaceImport(bindings))
        namespaceImports.add(bindings.name.text);
}


function getImportedAgentConstructors(namedImports) {
    const constructors = new Map();
    for (const [local, imported] of namedImports) {
        if (isAgentConstructorName(imported))
            constructors.set(local, imported);
    }

    return constructors;
}


function findCreatedAgentVariables(sourceFile, namedImports, namespaceImports, agentConstructors) {
    const declarations = findInitializedVariables(sourceFile);
    const variables = new Map();
    const defaultAgentName = [...agentConstructors.values()][0] ?? "Agent";
    let changed = true;
    while (changed) {
        changed = false;
        for (const declaration of declarations) {
            const variable = declaration.name.text;
            if (variables.has(variable))
                continue;

            changed = registerDeclaredAgent(declaration, namedImports, namespaceImports, agentConstructors, defaultAgentName, variables) || changed;
        }
    }

    return variables;
}


function registerDeclaredAgent(declaration, namedImports, namespaceImports, agentConstructors, defaultAgentName, variables) {
    const owner = getDeclaredAgentOwner(declaration, namedImports, namespaceImports, agentConstructors, defaultAgentName, variables);
    if (!owner)
        return false;

    variables.set(declaration.name.text, owner);

    return true;
}


function getDeclaredAgentOwner(declaration, namedImports, namespaceImports, agentConstructors, defaultAgentName, variables) {
    const initializer = unwrapExpression(declaration.initializer);
    return getAgentConstructorCall(initializer, namedImports, namespaceImports, agentConstructors) ??
        getAgentFactoryCall(initializer, namedImports, namespaceImports, defaultAgentName) ?? getAgentAlias(initializer, variables);
}


function findInitializedVariables(sourceFile) {
    const declarations = [];


    function visit(node) {
        if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.initializer)
            declarations.push(node);

        ts.forEachChild(node, visit);
    }


    visit(sourceFile);

    return declarations;
}


function getAgentConstructorCall(expression, namedImports, namespaceImports, agentConstructors) {
    if (!ts.isNewExpression(expression))
        return undefined;

    return getImportedAgentConstructor(expression.expression, namedImports, namespaceImports, agentConstructors);
}


function getAgentFactoryCall(expression, namedImports, namespaceImports, defaultAgentName) {
    if (!ts.isCallExpression(expression))
        return undefined;

    const importedFactory = getImportedName(expression.expression, namedImports, namespaceImports);
    const propertyFactory = ts.isPropertyAccessExpression(expression.expression) ? expression.expression.name.text : undefined;
    const isImportedFactory = importedFactory === "createAgent";
    const isKnownLocalFactory = propertyFactory === "createAgent" && defaultAgentName !== "Agent";

    return isImportedFactory || isKnownLocalFactory ? defaultAgentName : undefined;
}


function getImportedAgentConstructor(expression, namedImports, namespaceImports, agentConstructors) {
    if (ts.isIdentifier(expression)) {
        const imported = namedImports.get(expression.text);
        return imported && agentConstructors.has(expression.text) ? imported : undefined;
    }

    if (!ts.isPropertyAccessExpression(expression) || !ts.isIdentifier(expression.expression) ||
        !namespaceImports.has(expression.expression.text))
        return undefined;

    const constructor = expression.name.text;

    return isAgentConstructorName(constructor) ? constructor : undefined;
}


function getImportedName(expression, namedImports, namespaceImports) {
    if (ts.isIdentifier(expression))
        return namedImports.get(expression.text);

    if (ts.isPropertyAccessExpression(expression) && ts.isIdentifier(expression.expression) &&
        namespaceImports.has(expression.expression.text))
        return expression.name.text;

    return undefined;
}


function getAgentAlias(expression, variables) {
    return ts.isIdentifier(expression) ? variables.get(expression.text) : undefined;
}


function getAgentMethodCall(node, agentVariables) {
    if (!ts.isPropertyAccessExpression(node.expression) || !["generate", "stream"].includes(node.expression.name.text) ||
        !ts.isIdentifier(node.expression.expression))
        return undefined;

    const owner = agentVariables.get(node.expression.expression.text);
    return owner ? `${owner}.${node.expression.name.text}` : undefined;
}


function getLowLevelModelMethod(expression) {
    if (!ts.isPropertyAccessExpression(expression) || !lowLevelModelMethodPattern.test(expression.name.text))
        return undefined;

    return expression.name.text;
}


function isAgentConstructorName(name) {
    return agentConstructorNamePattern.test(name);
}


function unwrapExpression(node) {
    if (ts.isAwaitExpression(node) || ts.isParenthesizedExpression(node) || ts.isAsExpression(node) ||
        ts.isTypeAssertionExpression(node) || ts.isNonNullExpression(node) || ts.isSatisfiesExpression(node))
        return unwrapExpression(node.expression);

    return node;
}


function isModelCallName(name) {
    return modelCallNames.has(name) || modelCallPrefixPattern.test(name) || lowLevelModelMethodPattern.test(name);
}


function getPackageName(specifier) {
    if (!specifier || isBuiltin(specifier) || specifier.startsWith(".") || specifier.startsWith("/") || specifier.startsWith("#"))
        return undefined;

    const segments = specifier.split("/");
    return specifier.startsWith("@") ? segments.slice(0, 2).join("/") : segments[0];
}


function isBuiltin(specifier) {
    const normalized = specifier.replace(nodeProtocolPrefixPattern, "");
    return builtinNames.has(specifier) || builtinNames.has(normalized) ||
        [...builtinNames].some((name) => normalized.startsWith(`${name}/`));
}


export { collectSourceModelCallSites, getPackageName, isBuiltin };
