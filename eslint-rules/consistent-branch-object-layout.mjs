const indentationPattern = /^[\t ]*/u;
const functionTypes = new Set(["FunctionDeclaration", "FunctionExpression", "ArrowFunctionExpression"]);
const wrapperTypes = new Set(["TSAsExpression", "TSSatisfiesExpression", "TSNonNullExpression", "TSTypeAssertion"]);


function branchOwner(node) {
    for (let current = node.parent; current; current = current.parent) {
        if (functionTypes.has(current.type))
            return null;

        if (current.type === "SwitchStatement")
            return current;

        if (current.type === "IfStatement")
            return conditionalChainOwner(current);
    }

    return null;
}


function conditionalChainOwner(node) {
    while (node.parent.type === "IfStatement" && node.parent.alternate === node)
        node = node.parent;

    return node;
}


function objectArgument(node) {
    let argument = node.argument;
    while (argument && wrapperTypes.has(argument.type))
        argument = argument.expression;

    return argument?.type === "ObjectExpression" ? argument : null;
}


function multilineFix(sourceCode, node, fixer) {
    const opening = sourceCode.getFirstToken(node);
    const closing = sourceCode.getLastToken(node);
    const indentation = objectIndentation(sourceCode, node);
    const newline = sourceCode.text.includes("\r\n") ? "\r\n" : "\n";
    let content = sourceCode.text.slice(opening.range[1], closing.range[0]);
    for (let index = node.properties.length - 1; index > 0; index--) {
        const property = node.properties[index];
        const previous = node.properties[index - 1];
        if (property.loc.start.line !== previous.loc.end.line)
            continue;

        const offset = property.range[0] - opening.range[1];
        content = `${content.slice(0, offset).trimEnd()}${newline}${indentation}    ${content.slice(offset)}`;
    }

    if (node.loc.start.line !== node.loc.end.line)
        return fixer.replaceTextRange([opening.range[1], closing.range[0]], content);

    content = content.trim();
    const lines = content ? `${newline}${indentation}    ${content}${newline}${indentation}` : `${newline}${indentation}`;

    return fixer.replaceTextRange([opening.range[1], closing.range[0]], lines);
}


function objectIndentation(sourceCode, node) {
    const lineStart = sourceCode.text.lastIndexOf("\n", node.range[0] - 1) + 1;
    const prefix = sourceCode.text.slice(lineStart, node.range[0]);
    return indentationPattern.exec(prefix)[0];
}


function needsMultilineLayout(node) {
    return node.loc.start.line === node.loc.end.line || node.properties.some(
        (property, index) =>
            index > 0 && property.loc.start.line === node.properties[index - 1].loc.end.line
    );
}


export default {
    meta: {
        type: "layout",
        docs: { description: "Use multiline object literals consistently in yield and return branches." },
        fixable: "whitespace",
        schema: [],
        messages: { multiline: "Use a multiline object literal with one property per line consistently across branches." },
    },

    create(context) {
        const groups = new Map();


        function collect(node) {
            const object = objectArgument(node);
            const owner = branchOwner(node);
            if (!object || !owner)
                return;

            const objects = groups.get(owner) ?? [];
            objects.push(object);
            groups.set(owner, objects);
        }


        function checkGroups() {
            for (const objects of groups.values()) {
                if (!objects.some((object) => object.loc.start.line !== object.loc.end.line))
                    continue;

                for (const object of objects) {
                    if (!needsMultilineLayout(object))
                        continue;

                    context.report(
                        {
                            node: object,
                            messageId: "multiline",
                            fix: (fixer) => multilineFix(context.sourceCode, object, fixer),
                        }
                    );
                }
            }
        }


        return {
            ReturnStatement: collect,
            YieldExpression: collect,
            "Program:exit": checkGroups,
        };
    },
};
