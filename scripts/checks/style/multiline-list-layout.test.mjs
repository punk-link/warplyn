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


function normalize(source) {
    const linter = new Linter();
    const result = linter.verifyAndFix(source, config);
    assert.deepEqual(result.messages, []);
    assert.equal(linter.verifyAndFix(result.output, config).fixed, false);

    return result.output;
}


test(
    "JSX text does not affect delimiter matching",
    () => {
        const jsxConfig = {
            ...config,
            languageOptions: { parser: tseslint.parser, parserOptions: { ecmaFeatures: { jsx: true } } },
        };
        const linter = new Linter();
        const result = linter.verifyAndFix("const xs = [<span>[</span>,\n <span>]</span>];", jsxConfig);
        assert.deepEqual(result.messages, []);
        assert.equal(result.output, "const xs = [<span>[</span>, <span>]</span>];");
        assert.equal(linter.verifyAndFix(result.output, jsxConfig).fixed, false);
    }
);


test(
    "adjacent multiline array calls start on separate lines",
    () => {
        const source = "const xs = [\n    first(\n        a\n    ), second(\n        b\n    )\n];";
        assert.equal(normalize(source), source.replace("), second(", "),\n    second("));
    }
);


test(
    "partially wrapped short arrays become compact without changing their elements",
    () => {
        const source = 'const terms = ["history", "revision",\n    "versions"];';
        assert.equal(normalize(source), 'const terms = ["history", "revision", "versions"];');
        assert.equal(normalize("const values = [first,\n second,];"), "const values = [first, second,];");
    }
);


test(
    "already compact and fully expanded arrays retain their chosen layout",
    () => {
        for (const source of ["const xs = [one, two];", "const xs = [\n    one,\n    two\n];", "const xs = [];", "const xs = [,\n    ,];"])
            assert.equal(normalize(source), source);
    }
);


test(
    "nested arrays normalize independently from enclosing calls and objects",
    () => {
        const result = normalize("const xs = [\n    call(a, {\n        x: [one,\n            two], y: 2\n    }), call(b, { z: 3 })\n];");
        assert.ok(result.includes("x: [one, two]"));
        assert.ok(result.includes("    ),\n    call(b, { z: 3 })"));
    }
);


test(
    "comments and sparse array elisions survive expansion",
    () => {
        const result = normalize("const xs = [first, /* keep */\n, second];");
        assert.ok(result.includes("/* keep */"));
        const values = Function("first", "second", `${result}\nreturn xs;`)(1, 2);
        assert.equal(values.length, 3);
        assert.equal(1 in values, false);
        assert.equal(values[2], 2);
        const commented = normalize("const xs = [first, // keep\nsecond];");
        assert.ok(commented.includes("// keep"));
    }
);


test(
    "typed destructuring retains annotations, defaults, rest elements and holes",
    () => {
        const result = normalize("const [,\n    value = 2, ...rest]: number[] = values;");
        assert.ok(result.includes("]: number[] = values;"));
        assert.ok(result.includes("value = 2"));
        assert.ok(result.includes("...rest"));
        assert.equal(normalize("const [a,\n b = 2, ...rest]: number[] = values;"), "const [a, b = 2, ...rest]: number[] = values;");
        assert.ok(normalize("declare function f([a,\n b]?: number[]): void;").includes("[a, b]?: number[]"));
    }
);


test(
    "parenthesized sequence expressions retain array semantics",
    () => {
        const result = normalize("const xs = [(one, two),\n    three];");
        assert.equal(result, "const xs = [\n    (one, two),\n    three\n];");
        assert.deepEqual(Function("one", "two", "three", `${result}\nreturn xs;`)(1, 2, 3), [2, 3]);
    }
);


test(
    "parenthesized multiline entries keep closing and opening boundaries separate",
    () => {
        const result = normalize("const xs = [(\n one\n), (\n two\n)];");
        assert.ok(result.startsWith("const xs = [\n"));
        assert.ok(result.includes("    ),\n    ("));
        assert.ok(result.endsWith("    )\n];"));
    }
);


test(
    "expansion preserves CRLF and avoids creating long lines",
    () => {
        const word = '"' + "x".repeat(90) + '"';
        const source = `const xs = [${word},\r\n${word}];`;
        const result = normalize(source);
        assert.ok(result.startsWith("const xs = [\r\n"));
        assert.ok(!result.replaceAll("\r\n", "").includes("\n"));
        assert.ok(result.split("\r\n").every((line) => line.length <= 160));
    }
);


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
