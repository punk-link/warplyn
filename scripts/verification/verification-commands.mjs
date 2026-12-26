const commands = new Map(
    [
        [
            "locale-topology",
            {
                "name": "Locale topology",
                "args": [
                    "scripts/localization/check-locale-topology.mjs"
                ]
            }
        ],
        [
            "product-model",
            {
                "name": "Product model",
                "args": [
                    "scripts/product-model/product-model.mjs",
                    "check"
                ]
            }
        ],
        [
            "agent-documentation",
            {
                "name": "Agent documentation",
                "args": [
                    "scripts/checks/documentation/check-agent-docs.mjs"
                ]
            }
        ],
        [
            "complexity-and-file-length",
            {
                "name": "Complexity and file length",
                "args": [
                    "scripts/checks/source/complexity-check.mjs"
                ]
            }
        ],
        [
            "function-size",
            {
                "name": "Function size",
                "args": [
                    "scripts/checks/source/function-size-check.mjs",
                    "--failures-only"
                ]
            }
        ],
        [
            "changed-source-line-length",
            {
                "name": "Changed source line length",
                "args": [
                    "scripts/checks/source/check-line-length.mjs"
                ]
            }
        ],
        [
            "import-boundaries",
            {
                "name": "Import boundaries",
                "args": [
                    "scripts/checks/architecture/web-import-boundaries.mjs"
                ]
            }
        ],
        [
            "server-architecture-boundaries",
            {
                "name": "Server architecture boundaries",
                "args": [
                    "scripts/checks/architecture/server-architecture-boundaries.mjs"
                ]
            }
        ],
        [
            "evaluation-workspace-boundaries",
            {
                "name": "Evaluation workspace boundaries",
                "args": [
                    "scripts/checks/architecture/evaluation-boundaries.mjs"
                ]
            }
        ],
        [
            "model-call-inventory",
            {
                "name": "Model call inventory",
                "args": [
                    "scripts/checks/architecture/model-call-inventory.mjs"
                ]
            }
        ],
        [
            "assistant-instruction-assets",
            {
                "name": "Assistant instruction assets",
                "args": [
                    "run",
                    "instructions:check"
                ],
                "npm": true
            }
        ],
        [
            "eslint",
            {
                "name": "ESLint",
                "args": [
                    "node_modules/eslint/bin/eslint.js",
                    ".",
                    "--max-warnings",
                    "0"
                ]
            }
        ],
        [
            "changed-data-properties",
            {
                "name": "Changed data properties",
                "args": [
                    "scripts/checks/source/check-data-properties.mjs"
                ]
            }
        ],
        [
            "typecheck",
            {
                "name": "Typecheck",
                "args": [
                    "node_modules/typescript/bin/tsc",
                    "-b"
                ]
            }
        ],
        [
            "ui-terminology-table",
            {
                "name": "UI terminology table",
                "args": [
                    "--import",
                    "tsx",
                    "scripts/localization/generate-ui-terminology.mjs",
                    "--check"
                ]
            }
        ],
        [
            "assistant-instruction-tests",
            {
                "name": "Assistant instruction tests",
                "args": [
                    "run",
                    "instructions:test"
                ],
                "npm": true
            }
        ],
        [
            "script-and-workspace-tests",
            {
                "name": "Script and workspace tests",
                "args": [
                    "test"
                ],
                "npm": true
            }
        ]
    ]
);


const coreIds = [
    "locale-topology",
    "product-model",
    "agent-documentation",
    "complexity-and-file-length",
    "function-size",
    "changed-source-line-length",
    "import-boundaries",
    "server-architecture-boundaries",
    "evaluation-workspace-boundaries",
    "model-call-inventory",
    "assistant-instruction-assets",
    "eslint",
    "changed-data-properties",
    "typecheck",
    "ui-terminology-table"
];


const lintIds = [
    "locale-topology",
    "changed-source-line-length",
    "import-boundaries",
    "server-architecture-boundaries",
    "evaluation-workspace-boundaries",
    "model-call-inventory",
    "eslint",
    "changed-data-properties"
];


const testIds = [
    "assistant-instruction-tests",
    "script-and-workspace-tests"
];


export function coreStaticChecks(npmExecutable = process.env.npm_execpath) {
    return selectChecks(coreIds, npmExecutable);
}


export function coreTestChecks(npmExecutable = process.env.npm_execpath) {
    return selectChecks(testIds, npmExecutable);
}


export function lintVerificationChecks(dataPropertyArguments = []) {
    const checks = selectChecks(lintIds);
    checks.at(-1).args.push(...dataPropertyArguments);
    return checks;
}


function selectChecks(ids, npmExecutable) {
    return ids.map(
        (id) => {
            const command = commands.get(id);
            if (!command)
                throw new Error("Unknown verification check: " + id);

            if (command.npm && !npmExecutable)
                throw new Error("An npm executable is required for this verification step.");

            const args = command.npm ? [npmExecutable, ...command.args] : [...command.args];

            return { name: command.name, args };
        }
    );
}
