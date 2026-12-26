import assert from "node:assert/strict";
import test from "node:test";
import { runVerificationChecklist, runVerificationSequence } from "./verification-checklist.mjs";


test(
    "all static failures are collected before tests are skipped",
    () => {
        const attempted = [];
        const checks = ["line length", "ESLint", "data properties", "typecheck"].map((name) => ({ name }));
        const passed = runVerificationChecklist(
            checks,
            [{ name: "tests" }],
            (step) => {
                attempted.push(step.name);
                return step.name === "typecheck";
            }
        );
        assert.equal(passed, false);
        assert.deepEqual(attempted, checks.map((step) => step.name));
    }
);


test(
    "lint sequencing stops at the first failure and succeeds only when all checks pass",
    () => {
        const checks = ["locale", "ESLint", "properties"].map((name) => ({ name }));
        const attempted = [];
        const run = (step) => {
            attempted.push(step.name);
            return step.name !== "ESLint";
        };
        assert.equal(runVerificationSequence(checks, run), false);
        assert.deepEqual(attempted, ["locale", "ESLint"]);
        assert.equal(runVerificationSequence(checks, () => true), true);
    }
);


test(
    "tests run only after static checks pass and a test failure fails verification",
    () => {
        const attempted = [];
        const run = (step) => {
            attempted.push(step.name);
            return step.name !== "tests";
        };
        assert.equal(runVerificationChecklist([{ name: "lint" }], [{ name: "tests" }], run), false);
        assert.deepEqual(attempted, ["lint", "tests"]);
        assert.equal(runVerificationChecklist([{ name: "lint" }], [{ name: "tests" }], () => true), true);
    }
);
