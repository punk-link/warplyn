const noProductionIntlProvider = {
    meta: {
        type: "problem",
        docs: {
            description: "Keep production components on the application-level locale provider.",
        },
        messages: {
            nestedProvider: "Production components must consume the application I18nProvider instead of creating another IntlProvider.",
        },
        schema: [],
    },

    create(context) {
        return {
            JSXOpeningElement(node) {
                if (node.name.type === "JSXIdentifier" && node.name.name === "IntlProvider")
                    context.report(
                        {
                            node,
                            messageId: "nestedProvider",
                        }
                    );
            },
        };
    },
};


export default noProductionIntlProvider;
