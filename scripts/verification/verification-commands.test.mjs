import assert from "node:assert/strict";
import test from "node:test";
import { coreStaticChecks, coreTestChecks, lintVerificationChecks } from "./verification-commands.mjs";


test(
    "core preserves independent static gates and separate instruction and workspace tests",
    () => {
        const checks = coreStaticChecks("npm-cli.js");
        assert.deepEqual(
            checks.map(({ name }) => name),
            [
                "Locale topology",
                "Product model",
                "Agent documentation",
                "Complexity and file length",
                "Function size",
                "Changed source line length",
                "Import boundaries",
                "Server architecture boundaries",
                "Evaluation workspace boundaries",
                "Model call inventory",
                "Assistant instruction assets",
                "ESLint",
                "Changed data properties",
                "Typecheck",
                "UI terminology table"
            ]
        );
        assert.deepEqual(checks.find(({ name }) => name === "Function size").args.slice(1), ["--failures-only"]);
        assert.deepEqual(checks.find(({ name }) => name === "ESLint").args.slice(1), [".", "--max-warnings", "0"]);
        assert.deepEqual(checks.find(({ name }) => name === "Typecheck").args.slice(1), ["-b"]);
        assert.deepEqual(
            coreTestChecks("npm-cli.js"),
            [
                { name: "Assistant instruction tests", args: ["npm-cli.js", "run", "instructions:test"] },
                { name: "Script and workspace tests", args: ["npm-cli.js", "test"] }
            ]
        );
    }
);


test(
    "lint selects its original ordered subset from the shared core commands",
    () => {
        const names = [
            "Locale topology",
            "Changed source line length",
            "Import boundaries",
            "Server architecture boundaries",
            "Evaluation workspace boundaries",
            "Model call inventory",
            "ESLint",
            "Changed data properties"
        ];
        const core = coreStaticChecks("npm-cli.js");
        assert.deepEqual(lintVerificationChecks(), names.map((name) => core.find((check) => check.name === name)));
        const forwarded = lintVerificationChecks(["--all"]);
        assert.deepEqual(forwarded.slice(0, -1), lintVerificationChecks().slice(0, -1));
        assert.deepEqual(forwarded.at(-1).args, [...lintVerificationChecks().at(-1).args, "--all"]);
    }
);


test(
    "command selection isolates mutable results and requires npm only for npm commands",
    () => {
        const checks = coreStaticChecks("npm-cli.js");
        checks[0].name = "changed";
        checks[0].args.push("--changed");
        assert.equal(coreStaticChecks("npm-cli.js")[0].name, "Locale topology");
        assert.equal(coreStaticChecks("npm-cli.js")[0].args.length, 1);
        assert.deepEqual(
            checks.find(({ name }) => name === "Assistant instruction assets").args,
            ["npm-cli.js", "run", "instructions:check"]
        );
        const npmExecutablePattern = /npm executable/;
        assert.throws(() => coreStaticChecks(null), npmExecutablePattern);
        assert.throws(() => coreTestChecks(null), npmExecutablePattern);
        assert.equal(lintVerificationChecks().length, 8);
    }
);
