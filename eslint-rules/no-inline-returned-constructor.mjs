export default {
    meta: {
        type: "suggestion",
        schema: [],
        messages: { extract: "Construct this multiline service in a named variable before returning it." },
    },
    create(context) {
        return {
            "ReturnStatement > ObjectExpression > Property > NewExpression"(node) {
                if (node.loc.start.line !== node.loc.end.line)
                    context.report({ node, messageId: "extract" });
            },
        };
    },
};
