function isCallable(type) {
    if (!type)
        return false;

    if (type.type === "TSFunctionType")
        return true;

    if (type.type === "TSParenthesizedType")
        return isCallable(type.typeAnnotation);

    if (type.type === "TSUnionType" || type.type === "TSIntersectionType")
        return type.types.some(isCallable);

    return false;
}


export default {
    meta: {
        type: "suggestion",
        docs: { description: "Limit methods declared by an interface, counting overloads once." },
        schema: [
            {
                type: "object",
                properties: { max: { type: "integer", minimum: 1 } },
                additionalProperties: false,
            }
        ],
        messages: { tooMany: "Interface declares {{count}} methods; maximum is {{max}}. Split coherent responsibilities." },
    },

    create(context) {
        const max = context.options[0]?.max ?? 12;

        return {
            TSInterfaceDeclaration(node) {
                const names = new Set();
                for (const member of node.body.body) {
                    if (!isInterfaceMethod(member))
                        continue;

                    const name = member.key.name ?? member.key.value ?? context.sourceCode.getText(member.key);
                    names.add(`${member.computed ? "computed:" : ""}${name}`);
                }

                if (names.size > max)
                    context.report({ node: node.id, messageId: "tooMany", data: { count: names.size, max } });
            },
        };
    },
};


function isInterfaceMethod(member) {
    if (member.kind === "get" || member.kind === "set")
        return false;

    return member.type === "TSMethodSignature" ||
        member.type === "TSPropertySignature" && isCallable(member.typeAnnotation?.typeAnnotation);
}
