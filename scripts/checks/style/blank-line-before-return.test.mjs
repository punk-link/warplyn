import { RuleTester } from "eslint";

import rule from "../../../eslint-rules/blank-line-before-return.mjs";


const tester = new RuleTester();


tester.run(
    "blank-line-before-return",
    rule,
    {
        valid: [
            "function f() { a(); b(); return; }",
            "function f() { a(); b(); c();\n\nreturn; }",
            "function f() { a(); b(); c(); if (x) return; }",
            "function f() { a(); b(); c();\n\n// result\nreturn; }",
        ],
        invalid: [
            {
                code: "function f() { a(); b(); c();\nreturn; }",
                output: "function f() { a(); b(); c();\n\nreturn; }",
                errors: [{ messageId: "blankLine" }],
            },
            {
                code: "function f() { a(); b(); c(); return; }",
                output: "function f() { a(); b(); c();\n\n return; }",
                errors: [{ messageId: "blankLine" }],
            },
            {
                code: "function f() { a(); b(); c();\r\n// result\r\nreturn; }",
                output: "function f() { a(); b(); c();\r\n\r\n// result\r\nreturn; }",
                errors: [{ messageId: "blankLine" }],
            },
        ],
    }
);
