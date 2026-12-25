import assert from "node:assert/strict";
import test from "node:test";
import { ModelRequestBudget } from "../../../../src/application/model-execution/budgets/model-request-budget.js";

test(
    "nested callers share attempt and correction limits",
    () => {
        const budget = new ModelRequestBudget({ attempts: 3, corrections: 1, tokens: 100 });
        budget.reserve(10);
        budget.reserve(10, true);
        const exhaustedPattern = /exhausted/;
        assert.throws(() => budget.reserve(10, true), exhaustedPattern);
        budget.reserve(10);
        assert.throws(() => budget.reserve(0), exhaustedPattern);
    }
);

test(
    "concurrent callers reserve before awaiting provider work",
    async () => {
        const budget = new ModelRequestBudget({ attempts: 10, corrections: 0, tokens: 10 });
        const results = await Promise.allSettled(
            [1, 2].map(
                async () => {
                    const reservation = budget.reserve(10);
                    await Promise.resolve();
                    return reservation;
                }
            )
        );
        assert.equal(results.filter((result) => result.status === "fulfilled").length, 1);
    }
);

test(
    "unknown usage retains tokens and late duplicate settlement cannot refund twice",
    () => {
        const budget = new ModelRequestBudget({ attempts: 10, corrections: 0, tokens: 20 });
        const unknown = budget.reserve(10);
        unknown.settle();
        unknown.settle(0);
        const known = budget.reserve(10);
        known.settle(5);
        known.settle(0);
        budget.reserve(5);
        const exhaustedPattern = /exhausted/;
        assert.throws(() => budget.reserve(1), exhaustedPattern);
    }
);

test(
    "reported overages block future work",
    () => {
        const budget = new ModelRequestBudget({ attempts: 10, corrections: 0, tokens: 10 });
        budget.reserve(10).settle(11);
        const exhaustedPattern = /exhausted/;
        assert.throws(() => budget.reserve(0), exhaustedPattern);
    }
);
