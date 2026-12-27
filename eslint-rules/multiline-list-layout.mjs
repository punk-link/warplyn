function delimiters(sourceCode, node, items) {
    if (node.type === "ArrayExpression" || node.type === "ArrayPattern") {
        const opening = sourceCode.getFirstToken(node);
        return [opening, closingDelimiter(sourceCode, opening)];
    }

    if (node.type === "ObjectExpression")
        return [sourceCode.getFirstToken(node), sourceCode.getLastToken(node)];

    let opening = sourceCode.getTokenBefore(items[0]);
    if (node.callee)
        opening = sourceCode.getTokensBetween(node.typeArguments ?? node.callee, items[0])
            .find((token) => token.value === "(") ?? opening;

    if (opening.value !== "(")
        return null;

    const closing = closingDelimiter(sourceCode, opening);

    return closing ? [opening, closing] : null;
}


function compactArray(sourceCode, node, closing) {
    if (!node.elements || node.elements.some((item) => !item || item.loc.start.line !== item.loc.end.line) ||
        node.elements.some((item) => sourceCode.getTokenBefore(item).value === "(") ||
        sourceCode.getCommentsInside(node).length)
        return undefined;

    const trailingComma = sourceCode.getTokenBefore(closing).value === "," ? "," : "";
    const text = `[${node.elements.map((item) => sourceCode.getText(item)).join(", ")}${trailingComma}]`;
    const suffix = sourceCode.lines[closing.loc.end.line - 1].slice(closing.loc.end.column);

    return node.loc.start.column + text.length + suffix.length <= 160 ? text : undefined;
}


function itemBoundaries(sourceCode, items, opening, closing) {
    const boundaries = items.map(
        (item) => {
            let first = sourceCode.getFirstToken(item);
            let last = sourceCode.getLastToken(item);
            let before = sourceCode.getTokenBefore(first);
            while (before.value === "(" && before.range[0] > opening.range[0]) {
                first = before;
                before = sourceCode.getTokenBefore(first);
            }

            let after = sourceCode.getTokenAfter(last);
            while (after.value === ")" && after.range[1] < closing.range[1]) {
                last = after;
                after = sourceCode.getTokenAfter(last);
            }

            return { first, last };
        }
    );
    return [...boundaries, { first: closing, last: closing }];
}


function closingDelimiter(sourceCode, opening) {
    const closingValue = opening.value === "(" ? ")" : "]";
    let depth = 1;
    let closing = opening;
    while (depth > 0 && (closing = sourceCode.getTokenAfter(closing))) {
        if (closing.type !== "Punctuator")
            continue;

        if (closing.value === opening.value)
            depth++;
        else if (closing.value === closingValue)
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
            const items = (node.arguments ?? node.params ?? node.properties ?? node.elements)?.filter(Boolean);
            if (!items?.length)
                return;

            const pair = delimiters(sourceCode, node, items);
            if (!pair || pair[0].loc.start.line === pair[1].loc.end.line)
                return;

            const [opening, closing] = pair;
            const boundaries = itemBoundaries(sourceCode, items, opening, closing);
            const malformed = boundaries.some((item, index) => (boundaries[index - 1]?.last ?? opening).loc.end.line === item.first.loc.start.line);
            if (!malformed)
                return;

            const compact = compactArray(sourceCode, node, closing);
            if (compact) {
                context.report(
                    {
                        node,
                        messageId: "newline",
                        fix: (fixer) => fixer.replaceTextRange([opening.range[0], closing.range[1]], compact),
                    }
                );
                return;
            }

            separateItems(boundaries, opening);
        }


        function separateItems(boundaries, opening) {
            let previous = opening;
            for (const item of boundaries) {
                if (previous.loc.end.line === item.first.loc.start.line) {
                    const token = item.first;
                    const before = sourceCode.getTokenBefore(token, { includeComments: true });
                    context.report(
                        {
                            loc: token.loc,
                            messageId: "newline",
                            fix: (fixer) => fixer.replaceTextRange([before.range[1], token.range[0]], newline),
                        }
                    );
                }

                previous = item.last;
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
            ArrayExpression: check,
            ArrayPattern: check,
        };
    },
};
