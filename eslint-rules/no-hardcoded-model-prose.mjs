import { createModelProseFlow } from "./model-prose-flow.mjs";


const modelPropertyPattern = /^(?:system|prompt|instructions|authorGuidance|tools)$/;
const builderNamePattern = /(?:prompt|instructions|guidance|toolDescription)$/i;
const messageBuilderNamePattern = /^(?:create|build|compose|render).*messages?$/i;
const messageRoles = new Set(["system", "user", "assistant"]);
const toolPropertyNames = new Set(["inputSchema", "parameters", "execute"]);
const toolFactoryNames = new Set(["tool", "createTool", "defineTool", "jsonSchema"]);
const schemaTypes = new Set(["function", "object", "string", "array", "number", "integer", "boolean"]);
const diagnosticMethods = new Set(["log", "error", "warn", "debug", "info", "trace"]);
const toolNamePattern = /tools?(?:Definition|Description)?$/i;


export default {
    meta: {
        type: "problem",
        docs: { description: "Keep static model-facing prose in registered instruction assets." },
        schema: [],
        messages: { asset: "Move model-facing prose to a registered YAML instruction entry or standalone Markdown policy." },
    },
    create(context) {
        const flow = createModelProseFlow(context);

        return {
            AssignmentExpression(node) {
                if (node.left.type !== "MemberExpression")
                    return;

                const name = node.left.computed ? node.left.property.value : node.left.property.name;
                if (modelPropertyPattern.test(name ?? ""))
                    flow.inspect(node.right);
            },
            Property(node) {
                const name = node.key.name ?? node.key.value;
                if (modelPropertyPattern.test(name ?? "") || name === "content" && isMessage(node.parent))
                    flow.inspect(node.value);

                if (name === "description" && isToolDescription(node))
                    flow.inspect(node.value);
            },
            CallExpression(node) {
                if (node.callee.type === "MemberExpression" && ["describe", "meta"].includes(node.callee.property.name))
                    node.arguments.forEach(flow.inspect);

                if (node.callee.type === "MemberExpression" && ["render", "renderComposition"].includes(node.callee.property.name))
                    node.arguments.forEach(flow.inspect);
            },
            FunctionDeclaration(node) {
                if (isBuilderName(node.id?.name ?? ""))
                    flow.inspectFunctionReturns(node);
            },
            VariableDeclarator(node) {
                if (isBuilderName(node.id.name ?? "")) {
                    flow.inspectFunctionReturns(node.init);
                    if (!["ArrowFunctionExpression", "FunctionExpression"].includes(node.init?.type))
                        flow.inspect(node.init);
                }
            },
        };
    },
};


function isBuilderName(name) {
    return builderNamePattern.test(name) || messageBuilderNamePattern.test(name);
}


function isMessage(node) {
    return node.type === "ObjectExpression" && node.properties.some(
        (property) => (property.key?.name ?? property.key?.value) === "role" &&
            (property.value?.type !== "Literal" || messageRoles.has(property.value.value))
    );
}


function isToolDescription(node) {
    for (let parent = node.parent; parent; parent = parent.parent) {
        if (parent.type === "CallExpression" && parent.callee.type === "MemberExpression" && diagnosticMethods.has(parent.callee.property.name))
            return false;

        if (isToolContext(parent))
            return true;
    }

    return false;
}


function isToolContext(node) {
    switch (node.type) {
        case "ObjectExpression":
            return hasToolShape(node);
        case "VariableDeclarator":
            return toolNamePattern.test(node.id.name ?? "");
        case "Property":
            return toolNamePattern.test(node.key.name ?? node.key.value ?? "");
        case "CallExpression":
            return toolFactoryNames.has(node.callee.name);
        default:
            return false;
    }
}


function hasToolShape(node) {
    return node.properties.some(
        (property) => toolPropertyNames.has(property.key?.name ?? property.key?.value) ||
            (property.key?.name ?? property.key?.value) === "type" && schemaTypes.has(property.value?.value)
    );
}
