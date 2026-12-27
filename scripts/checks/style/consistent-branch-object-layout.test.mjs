import { RuleTester } from "eslint";
import tseslint from "typescript-eslint";

import rule from "../../../eslint-rules/consistent-branch-object-layout.mjs";


const tester = new RuleTester({ languageOptions: { parser: tseslint.parser } });


tester.run(
    "consistent-branch-object-layout",
    rule,
    {
        valid: [
            "function f(x) { if (x) return { a: 1 }; else return { b: 2 }; }",
            "function f(x) { if (x) return {\na: 1\n}; else return {\nb: 2\n}; }",
            "function f(x) { if (x) return {\na: 1\n}; return { b: 2 }; }",
            "function f(x) { const a = {\na: 1\n}; const b = { b: 2 }; }",
            "function f(x) { if (x) { const g = () => { return {\na: 1\n}; }; return { b: 2 }; } }",
            "function f(x) { if (x) { if (y) return {\na: 1\n}; } else return { b: 2 }; }",
            "function f(x) { switch (x) { case 1: return {\na: 1\n}; } switch (x) { case 2: return { b: 2 }; } }",
            "function f(x) { if (x) return [{\na: 1\n}]; else return { b: 2 }; }",
        ],
        invalid: [
            {
                code: "function f(x) { if (x) return { a: 1, b: 2 }; else return {\nc: 3, d: 4\n}; }",
                output: "function f(x) { if (x) return {\n    a: 1,\n    b: 2\n}; else return {\nc: 3,\n    d: 4\n}; }",
                errors: [{ messageId: "multiline" }, { messageId: "multiline" }],
            },
            {
                code: "function f(x) { if (x) return {\na: call(1, 2), /* keep */ ...rest, b: 2\n}; }",
                output: "function f(x) { if (x) return {\na: call(1, 2), /* keep */\n    ...rest,\n    b: 2\n}; }",
                errors: [{ messageId: "multiline" }],
            },
            ...["\n", "\r\n"].map(
                (newline) => ({
                    code: [
                        "function* f(x) {",
                        "    switch (x) {",
                        "        case 1: yield { a: 1 }; break;",
                        "        default: yield {",
                        "            b: 2,",
                        "        };",
                        "    }",
                        "}",
                    ].join(newline),
                    output: [
                        "function* f(x) {",
                        "    switch (x) {",
                        "        case 1: yield {",
                        "            a: 1",
                        "        }; break;",
                        "        default: yield {",
                        "            b: 2,",
                        "        };",
                        "    }",
                        "}",
                    ].join(newline),
                    errors: [{ messageId: "multiline" }],
                })
            ),
            {
                code: "function f(x) { if (x) return { a: 1 }; else if (y) return {\nb: 2\n}; else return {}; }",
                output: "function f(x) { if (x) return {\n    a: 1\n}; else if (y) return {\nb: 2\n}; else return {\n}; }",
                errors: [{ messageId: "multiline" }, { messageId: "multiline" }],
            },
            {
                code: "function f(x) { if (x) return ({ /* keep */ a: 1 } as T); else return {\nb: 2\n} satisfies T; }",
                output: "function f(x) { if (x) return ({\n    /* keep */ a: 1\n} as T); else return {\nb: 2\n} satisfies T; }",
                errors: [{ messageId: "multiline" }],
            },
            {
                code: "function f(x) { switch (x) { case 1: { return { a: 1 }; } default: return {\nb: 2\n}; } }",
                output: "function f(x) { switch (x) { case 1: { return {\n    a: 1\n}; } default: return {\nb: 2\n}; } }",
                errors: [{ messageId: "multiline" }],
            },
        ],
    }
);
