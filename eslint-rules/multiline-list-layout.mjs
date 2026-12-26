function delimiters(sourceCode, node, items) {
    if (node.type === "ObjectExpression")
        return [sourceCode.getFirstToken(node), sourceCode.getLastToken(node)];

    let opening = sourceCode.getTokenBefore(items[0]);
    if (node.callee)
        opening = sourceCode.getTokensBetween(node.typeArguments ?? node.callee, items[0])
            .find((token) => token.value === "(") ?? opening;

    if (opening.value !== "(")
        return null;

    const closing = closingParenthesis(sourceCode, opening);

    return closing ? [opening, closing] : null;
}


function closingParenthesis(sourceCode, opening) {
    let depth = 1;
    let closing = opening;
    while (depth > 0 && (closing = sourceCode.getTokenAfter(closing))) {
        if (closing.value === "(")
            depth++;
        else if (closing.value === ")")
            depth--;
    }

    return closing;
}


export default {
    meta: {
        type: "layout",
        docs: { description: "Place multiline list items and delimiters on separate lines." },
        fixable: "whitespace",
        schema: [],
        messages: { newline: "Place each multiline list item and closing delimiter on a separate line." },
    },

    create(context) {
        const sourceCode = context.sourceCode;
        const newline = sourceCode.text.includes("\r\n") ? "\r\n" : "\n";


        function check(node) {
            const items = node.arguments ?? node.params ?? node.properties;
            if (!items?.length)
                return;

            const pair = delimiters(sourceCode, node, items);
            if (!pair || pair[0].loc.start.line === pair[1].loc.end.line)
                return;

            const [opening, closing] = pair;
            const boundaries = [...items, closing];
            let previous = opening;
            for (const item of boundaries) {
                if (previous.loc.end.line === item.loc.start.line) {
                    const token = sourceCode.getFirstToken(item) ?? item;
                    const before = sourceCode.getTokenBefore(token, { includeComments: true });
                    context.report(
                        {
                            loc: item.loc,
                            messageId: "newline",
                            fix: (fixer) => fixer.replaceTextRange([before.range[1], token.range[0]], newline),
                        }
                    );
                }

                previous = item;
            }
        }


        return {
            CallExpression: check,
            NewExpression: check,
            FunctionDeclaration: check,
            FunctionExpression: check,
            ArrowFunctionExpression: check,
            TSDeclareFunction: check,
            TSMethodSignature: check,
            TSFunctionType: check,
            ObjectExpression: check,
        };
    },
};
