import js from "@eslint/js";
import stylistic from "@stylistic/eslint-plugin";
import { defineConfig } from "eslint/config";
import reactHooks from "eslint-plugin-react-hooks";
import globals from "globals";
import tseslint from "typescript-eslint";

import projectStyle from "./eslint-rules/project-style.mjs";


const sourceFiles = ["**/*.{js,jsx,mjs,cjs,ts,tsx,mts,cts}"];
const testFiles = ["**/*.test.{js,jsx,mjs,cjs,ts,tsx,mts,cts}"];


export default defineConfig(
    {
        ignores: [
            "**/coverage/**",
            "**/dist/**",
            "**/dist-tests/**",
            "**/dist-test-support/**",
            "**/node_modules/**",
            "site/user-docs/.vitepress/cache/**",
            "site/user-docs/.vitepress/.temp/**",
            "site/public/docs/**",
        ],
    },
    {
        files: sourceFiles,
        extends: [
            js.configs.recommended,
            tseslint.configs.recommended,
            tseslint.configs.stylistic,
        ],
        plugins: {
            "@stylistic": stylistic,
            "project-style": projectStyle,
        },
        rules: {
            "@typescript-eslint/max-params": ["error", { max: 9 }],
            "project-style/multiline-list-layout": "error",
            "project-style/no-inline-returned-constructor": "warn",
            "project-style/max-interface-methods": ["warn", { max: 12 }],
            "project-style/blank-line-before-return": "error",
            "project-style/consistent-branch-object-layout": "error",
            "project-style/conditional-braces": "error",
            "project-style/multiline-long-strings": "error",
            "project-style/multiline-many-jsx-attributes": "error",
            "project-style/multiline-jsx-opening-tag": "error",
            "project-style/named-regex": "error",
            "project-style/named-unicode-characters": "error",
            "project-style/no-behavior-comments": "error",
            "project-style/sql-query-layout": "error",
            "project-style/switch-case-body-newline": "error",
            "project-style/two-blank-lines-between-declarations": "error",
            "@stylistic/brace-style": ["error", "1tbs"],
            "@stylistic/comma-spacing": "error",
            "@stylistic/comma-style": ["error", "last"],
            "@stylistic/eol-last": ["error", "always"],
            "@stylistic/indent": [
                "error",
                4,
                {
                    SwitchCase: 1,
                    ignoredNodes: ["JSXClosingElement", "JSXClosingFragment"],
                }
            ],
            "@stylistic/keyword-spacing": "error",
            "@stylistic/lines-between-class-members": "off",
            "@stylistic/max-statements-per-line": [
                "error",
                {
                    max: 1,
                }
            ],
            "@stylistic/no-trailing-spaces": "error",
            "@stylistic/nonblock-statement-body-position": ["error", "below"],
            "@stylistic/operator-linebreak": [
                "error",
                "after",
                {
                    overrides: {
                        "|": "before",
                        "?": "before",
                        ":": "before",
                    },
                }
            ],
            "@stylistic/padding-line-between-statements": [
                "error",
                {
                    blankLine: "always",
                    prev: ["if", "for", "while", "do", "switch", "try"],
                    next: "*",
                },
            ],
            "@stylistic/quotes": [
                "error",
                "double",
                {
                    avoidEscape: true,
                }
            ],
            "@stylistic/semi": ["error", "always"],
            "@stylistic/space-before-blocks": "error",
            "@stylistic/jsx-closing-tag-location": ["error", "line-aligned"],
        },
    },
    {
        files: [
            "packages/server/**/*.{ts,tsx}",
            "packages/ai-evaluation/**/*.{ts,tsx}",
            "packages/electron/**/*.{js,ts}",
            "packages/web/vite.config.ts",
            "scripts/**/*.{js,mjs,cjs}"
        ],
        languageOptions: {
            globals: globals.node,
        },
    },
    {
        files: ["packages/web/{src,tests}/**/*.{ts,tsx}", "site/**/*.mjs"],
        languageOptions: {
            globals: globals.browser,
        },
    },
    {
        files: ["packages/web/{src,tests}/**/*.{ts,tsx}"],
        plugins: {
            "react-hooks": reactHooks,
        },
        rules: {
            "project-style/no-accessible-label-selector": "error",
            "project-style/no-production-intl-provider": "error",
            "project-style/no-untranslated-ui-copy": [
                "error",
                {
                    allowedLiterals: [
                        "S",
                        "Warplyn",
                    ],
                }
            ],
            "react-hooks/exhaustive-deps": "warn",
            "react-hooks/rules-of-hooks": "error",
        },
    },
    {
        files: ["packages/web/src/i18n/I18nProvider.tsx"],
        rules: {
            "project-style/no-production-intl-provider": "off",
        },
    },
    {
        files: ["packages/server/src/**/*.{ts,tsx,mts,cts}"],
        rules: {
            "project-style/no-hardcoded-model-prose": "error",
        },
    },
    {
        files: testFiles,
        rules: {
            "@typescript-eslint/no-explicit-any": "off",
            "project-style/no-accessible-label-selector": "off",
            "project-style/no-production-intl-provider": "off",
            "project-style/no-untranslated-ui-copy": "off",
            "require-yield": "off",
        },
    },
);
