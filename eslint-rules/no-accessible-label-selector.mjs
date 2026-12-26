import { literalString } from "./literal-string.mjs";

const noAccessibleLabelSelector = {
    meta: {
        type: "problem",
        docs: {
            description: "Prevent localized accessible names from becoming DOM selectors.",
        },
        messages: {
            localizedSelector: "Use a ref or stable data attribute instead of selecting an element by its localized accessible label.",
        },
        schema: [],
    },

    create(context) {
        const selectorMethods = new Set(
            [
                "closest",
                "matches",
                "querySelector",
                "querySelectorAll",
            ]
        );

        return {
            CallExpression(node) {
                if (node.callee.type !== "MemberExpression" || node.callee.computed ||
                    node.callee.property.type !== "Identifier" || !selectorMethods.has(node.callee.property.name))
                    return;

                const selector = literalString(node.arguments[0]);

                if (selector?.includes("aria-label"))
                    context.report(
                        {
                            node: node.arguments[0],
                            messageId: "localizedSelector",
                        }
                    );
            },
        };
    },
};


export default noAccessibleLabelSelector;
