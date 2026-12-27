import { literalString } from "./literal-string.mjs";

const unicodeLetterPattern = /\p{L}/u;


const noUntranslatedUiCopy = {
    meta: {
        type: "problem",
        docs: {
            description: "Require application-owned visible and accessible copy to resolve through the ICU catalog.",
        },
        messages: {
            untranslatedCopy: "Move application-owned UI copy to the typed ICU catalog and format it with a semantic message ID.",
        },
        schema: [
            {
                type: "object",
                properties: {
                    allowedLiterals: {
                        type: "array",
                        items: {
                            type: "string",
                        },
                        uniqueItems: true,
                    },
                },
                additionalProperties: false,
            }
        ],
    },

    create(context) {
        const allowedLiterals = new Set(context.options[0]?.allowedLiterals ?? []);
        const visibleAttributes = new Set(
            [
                "alt",
                "aria-label",
                "description",
                "hint",
                "label",
                "message",
                "placeholder",
                "title",
            ]
        );


        function isApplicationCopy(value) {
            const copy = value.trim();

            return unicodeLetterPattern.test(copy) && !allowedLiterals.has(copy);
        }


        function reportIfApplicationCopy(node, value) {
            if (isApplicationCopy(value))
                context.report(
                    {
                        node,
                        messageId: "untranslatedCopy",
                    }
                );
        }


        return {
            JSXText(node) {
                reportIfApplicationCopy(node, node.value);
            },

            JSXExpressionContainer(node) {
                if (node.parent.type === "JSXAttribute")
                    return;

                const value = literalString(node.expression);

                if (value !== undefined)
                    reportIfApplicationCopy(node, value);
            },

            JSXAttribute(node) {
                if (node.name.type !== "JSXIdentifier" || !visibleAttributes.has(node.name.name) || !node.value)
                    return;

                if (node.value.type === "Literal") {
                    const value = literalString(node.value);

                    if (value !== undefined)
                        reportIfApplicationCopy(node.value, value);

                    return;
                }

                if (node.value.type !== "JSXExpressionContainer")
                    return;

                const value = literalString(node.value.expression);

                if (value !== undefined)
                    reportIfApplicationCopy(node.value, value);
            },
        };
    },
};


export default noUntranslatedUiCopy;
