const schemaMethods = new Set(["min", "max", "length"]);
const truncationMethods = new Set(["slice", "substring", "substr"]);


export default {
    meta: {
        type: "problem",
        docs: { description: "Name domain policy bounds used in validation and model input truncation." },
        schema: [],
        messages: { policy: "Use a named limit from the owning domain instead of an inline policy bound." },
    },
    create(context) {
        return {
            Property(node) {
                if (["maxOutputTokens", "maxUses", "maxInputBytes"].includes(node.key.name ?? node.key.value) &&
                    containsPolicyNumber(node.value, context.sourceCode.visitorKeys))
                    context.report({ node: node.value, messageId: "policy" });
            },
            BinaryExpression(node) {
                if (![">", ">=", "<", "<="].includes(node.operator))
                    return;

                const bounds = [[node.left, node.right], [node.right, node.left]];
                for (const [value, bound] of bounds) {
                    if (value.type === "MemberExpression" && ["length", "size"].includes(value.property.name) &&
                        containsPolicyNumber(bound, context.sourceCode.visitorKeys))
                        context.report({ node: bound, messageId: "policy" });
                }
            },
            CallExpression(node) {
                if (node.callee.type === "MemberExpression" && node.callee.object.name === "Math")
                    return;

                const method = getMethodName(node.callee);
                if (isDigestWidth(node, method))
                    return;

                let bounds = [];
                if (schemaMethods.has(method))
                    bounds = node.arguments;
                else if (truncationMethods.has(method))
                    bounds = node.arguments.length === 1 ? node.arguments : node.arguments.slice(1);
                else if (method === "conversationHistory")
                    bounds = node.arguments.slice(1);
                else if (method === "isStepCount")
                    bounds = node.arguments;

                for (const bound of bounds) {
                    if (containsPolicyNumber(bound, context.sourceCode.visitorKeys))
                        context.report({ node: bound, messageId: "policy" });
                }
            },
        };
    },
};


function getMethodName(callee) {
    if (callee.type === "Identifier")
        return ["isStepCount", "conversationHistory"].includes(callee.name) ? callee.name : undefined;

    if (callee.type === "MemberExpression")
        return callee.computed ? callee.property.value : callee.property.name;

    return undefined;
}


function containsPolicyNumber(node, visitorKeys) {
    if (!node)
        return false;

    if (node.type === "Literal")
        return typeof node.value === "number" && Math.abs(node.value) > 1;

    if (["TSAsExpression", "TSTypeAssertion", "TSNonNullExpression"].includes(node.type))
        return containsPolicyNumber(node.expression, visitorKeys);

    if (!["BinaryExpression", "ConditionalExpression", "UnaryExpression", "LogicalExpression"].includes(node.type))
        return false;

    return (visitorKeys[node.type] ?? []).some(
        (key) => key !== "test" && containsPolicyNumber(node[key], visitorKeys)
    );
}


function isDigestWidth(node, method) {
    if (method !== "length" || node.arguments[0]?.value !== 64)
        return false;

    for (let parent = node.parent; parent; parent = parent.parent) {
        if (parent.type === "Property")
            return (parent.key.name ?? parent.key.value) === "expectedHash";
    }

    return false;
}
