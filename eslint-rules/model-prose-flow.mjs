const prosePattern = /[\p{L}][\p{L}\p{N}'’,-]*(?:[ \t\r\n]+[\p{L}\p{N}][\p{L}\p{N}'’,-]*)+[.:!?]?|(?:^|\s)[\p{L}]{2,}[:.!?](?:$|\s)|\{\{[A-Za-z]|\([\p{L}]+\)/u;
const structuralNamePattern = /^(?:role|type|name|id|kind|capability|operation|target|status|code|execute|enum|const)$/;
const assetMethods = new Set(["render", "renderComposition", "getVersionHash", "getCompositionVersionHash"]);
const classificationMethods = new Set(["enum", "nativeEnum", "literal"]);
const registeredFallbacks = new Set(["None", "Unspecified"]);


export function createModelProseFlow(context) {
    const source = context.sourceCode;
    const reported = new Set();
    const visited = new Set();


    function inspect(node) {
        if (!node || visited.has(node))
            return;

        visited.add(node);
        if (node.type === "Literal" && typeof node.value === "string") {
            report(node, node.value);
        } else if (node.type === "TemplateLiteral") {
            for (const quasi of node.quasis)
                report(quasi, quasi.value.cooked ?? quasi.value.raw);

            node.expressions.forEach(inspect);
        } else {
            inspectExpression(node);
        }
    }


    function report(node, text) {
        if ((!prosePattern.test(text) && !registeredFallbacks.has(text.trim())) || reported.has(node))
            return;

        reported.add(node);
        context.report({ node, messageId: "asset" });
    }


    function inspectExpression(node) {
        switch (node.type) {
            case "Identifier":
                inspectIdentifier(node);
                break;
            case "CallExpression":
                inspectCall(node);
                break;
            case "MemberExpression":
                inspectMember(node);
                break;
            case "ObjectExpression":
                node.properties.forEach(inspectProperty);
                break;
            case "ConditionalExpression":
                inspect(node.consequent);
                inspect(node.alternate);
                break;
            case "ThrowStatement":
                break;
            default:
                inspectChildren(node);
        }
    }


    function inspectIdentifier(node) {
        const variable = findVariable(source.getScope(node), node.name);
        for (const definition of variable?.defs ?? []) {
            if (definition.type === "Variable")
                inspect(definition.node.init);
        }

        for (const reference of variable?.references ?? []) {
            if (reference.isWrite())
                inspect(reference.writeExpr);

            const member = reference.identifier.parent;
            if (member?.type === "MemberExpression" && ["push", "unshift", "splice"].includes(member.property.name) &&
                member.parent.type === "CallExpression")
                member.parent.arguments.forEach(inspect);
        }
    }


    function inspectCall(node) {
        const method = node.callee.type === "MemberExpression" ? node.callee.property.name : undefined;
        if (assetMethods.has(method) || classificationMethods.has(method) ||
            node.callee.object?.name === "JSON" && ["stringify", "parse"].includes(method))
            return;

        if (node.callee.type === "Identifier") {
            const variable = findVariable(source.getScope(node), node.callee.name);
            for (const definition of variable?.defs ?? [])
                inspectFunctionReturns(definition.node.type === "VariableDeclarator" ? definition.node.init : definition.node);
        } else if (node.callee.type === "MemberExpression") {
            inspect(node.callee.object);
        }

        node.arguments.forEach(inspect);
    }


    function inspectMember(node) {
        if (node.object.type !== "Identifier") {
            inspect(node.object);
            return;
        }

        const variable = findVariable(source.getScope(node), node.object.name);
        for (const definition of variable?.defs ?? []) {
            const object = definition.node.init;
            if (object?.type === "ArrayExpression" && node.computed)
                inspect(object);

            if (object?.type === "ObjectExpression")
                inspectObjectMember(object, node);
            else if (object?.type !== "ArrayExpression")
                inspect(object);
        }
    }


    function inspectObjectMember(object, member) {
        for (const property of object.properties) {
            if (member.computed || property.key?.name === member.property.name)
                inspectProperty(property);
        }
    }


    function inspectProperty(property) {
        const key = property.key?.name ?? property.key?.value;
        if (!structuralNamePattern.test(key ?? ""))
            inspect(property.value ?? property.argument);
    }


    function inspectFunctionReturns(node) {
        if (!node?.body)
            return;

        if (node.body.type !== "BlockStatement")
            inspect(node.body);
        else
            visitReturns(node.body, inspect, source.visitorKeys);
    }


    function inspectChildren(node) {
        for (const key of source.visitorKeys[node.type] ?? []) {
            const child = node[key];
            if (Array.isArray(child))
                child.forEach(inspect);
            else
                inspect(child);
        }
    }


    return { inspect, inspectFunctionReturns };
}


function findVariable(scope, name) {
    for (let current = scope; current; current = current.upper) {
        const variable = current.set.get(name);
        if (variable)
            return variable;
    }
}


function visitReturns(node, inspect, visitorKeys) {
    if (node.type === "ReturnStatement") {
        inspect(node.argument);
        return;
    }

    if (["FunctionDeclaration", "FunctionExpression", "ArrowFunctionExpression"].includes(node.type))
        return;

    for (const key of visitorKeys[node.type] ?? []) {
        const children = Array.isArray(node[key]) ? node[key] : [node[key]];
        for (const child of children.filter(Boolean))
            visitReturns(child, inspect, visitorKeys);
    }
}
