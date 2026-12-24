export default {
    meta: {
        type: "layout",
        docs: { description: "Separate returns in blocks containing more than three statements." },
        fixable: "whitespace",
        schema: [],
        messages: { blankLine: "Add a blank line before return in blocks with more than three statements." },
    },

    create(context) {
        const sourceCode = context.sourceCode;

        return {
            ReturnStatement(node) {
                const block = node.parent;
                if (block.type !== "BlockStatement" || block.body.length <= 3)
                    return;

                const index = block.body.indexOf(node);
                if (index <= 0)
                    return;

                const previous = block.body[index - 1];
                const tokens = sourceCode.getTokensBetween(previous, node, { includeComments: true });
                const boundaries = [sourceCode.getLastToken(previous), ...tokens, sourceCode.getFirstToken(node)];
                const hasBlankLine = boundaries.some(
                    (token, position) =>
                        position > 0 && token.loc.start.line - boundaries[position - 1].loc.end.line > 1
                );
                if (hasBlankLine)
                    return;

                context.report(
                    {
                        node,
                        messageId: "blankLine",
                        fix(fixer) {
                            const newline = sourceCode.text.includes("\r\n") ? "\r\n" : "\n";
                            const sameLine = previous.loc.end.line === (tokens[0] ?? node).loc.start.line;
                            return fixer.insertTextAfter(previous, sameLine ? newline.repeat(2) : newline);
                        },
                    }
                );
            },
        };
    },
};
