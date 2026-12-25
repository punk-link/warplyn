import assert from "node:assert/strict";
import test from "node:test";
import { withAiOperation } from "../../../../src/application/telemetry/contracts/ai-operation-context.js";
import { ModelRequestBudget } from "../../../../src/application/model-execution/budgets/model-request-budget.js";
import {
    createModelRequestBudget,
    getModelRequestBudget,
    runWithModelRequestBudget,
} from "../../../../src/application/model-execution/budgets/model-request-context.js";

test(
    "operation iteration and nested operation reuse one ledger while independent metadata stays separate",
    async () => {
        const parent = new ModelRequestBudget({ attempts: 1, corrections: 0, tokens: 10 });
        let committed = "unchanged";


        async function* nested() {
            assert.equal(getModelRequestBudget(), parent);
            parent.reserve(10);
            committed = "committed";
            yield committed;
        }


        async function* outer() {
            assert.equal(getModelRequestBudget(), parent);
            yield* withAiOperation("nested", nested());
            await runWithModelRequestBudget(
                async () => {
                    assert.notEqual(getModelRequestBudget(), parent);
                    getModelRequestBudget()!.reserve(10);
                },
                createModelRequestBudget()
            );
            const exhaustedPattern = /exhausted/;
            assert.throws(() => getModelRequestBudget()!.reserve(1), exhaustedPattern);
            assert.equal(committed, "committed");
        }


        await runWithModelRequestBudget(
            async () => {
                for await (const value of withAiOperation("parent", outer()))
                    assert.equal(value, "committed");
            },
            parent
        );
        assert.equal(getModelRequestBudget(), undefined);
    }
);
