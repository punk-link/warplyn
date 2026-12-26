import assert from "node:assert/strict";
import test from "node:test";
import { Linter } from "eslint";
import stylistic from "@stylistic/eslint-plugin";
import tseslint from "typescript-eslint";

import layout from "../../../eslint-rules/multiline-list-layout.mjs";
import constructors from "../../../eslint-rules/no-inline-returned-constructor.mjs";


const config = {
    languageOptions: { parser: tseslint.parser },
    plugins: { layout: { rules: { lists: layout, constructors } }, stylistic },
    rules: { "layout/lists": "error", "layout/constructors": "warn", "stylistic/indent": ["error", 4] },
};


test(
    "multiline lists expand recursively and reach a stable result",
    () => {
        const linter = new Linter();
        const source = "function f(a: string,\nb: string) {\n    return call(a, {\nx: 1, y: 2\n}, b);\n}";
        const result = linter.verifyAndFix(source, config);
        assert.deepEqual(result.messages, []);
        assert.ok(result.output.includes("            x: 1,\n            y: 2\n"));
        assert.ok(result.output.includes("function f(\n    a: string,\n    b: string\n)"));
        assert.equal(linter.verifyAndFix(result.output, config).fixed, false);
    }
);


test(
    "single line lists and unparenthesized arrows remain compact",
    () => {
        const source = "const f = x => call(x, { a: 1, b: 2 });";
        assert.equal(new Linter().verifyAndFix(source, config).output, source);
    }
);


test(
    "fixes preserve comments, parenthesized arguments and constructor syntax",
    () => {
        const source = "const x = new Factory(\n(a), /* keep */ b);";
        const result = new Linter().verifyAndFix(source, config);
        assert.deepEqual(result.messages, []);
        assert.ok(result.output.includes("/* keep */"));
        assert.ok(result.output.includes("(a)"));
    }
);


test(
    "returned multiline constructors warn without an unsafe extraction fix",
    () => {
        const result = new Linter().verifyAndFix("function f() { return { service: new Service(a,\nb) }; }", config);
        assert.equal(result.messages.length, 1);
        assert.equal(result.messages[0].ruleId, "layout/constructors");
        assert.equal(result.messages[0].severity, 1);
    }
);


test(
    "generic callback types use the call parentheses",
    () => {
        const source = "const x = call<(a: number) => void>(first,\nsecond);";
        const result = new Linter().verifyAndFix(source, config);
        assert.deepEqual(result.messages, []);
        assert.ok(result.output.includes("void>(\n"));
        assert.equal(new Linter().verifyAndFix(result.output, config).fixed, false);
    }
);


test(
    "multiline parameter types preserve CRLF",
    () => {
        const source = "function f(a: {\r\nx: number, y: number\r\n}, b: string) {}";
        const result = new Linter().verifyAndFix(source, config);
        assert.deepEqual(result.messages, []);
        assert.ok(result.output.includes("function f(\r\n"));
        assert.ok(result.output.includes("\r\n    b: string\r\n)"));
    }
);
