import assert from "node:assert/strict";
// Product scenarios: settings.parent-model-budget
import test from "node:test";
import { MockLanguageModelV3 } from "ai/test";
import { ModelRequestBudget } from "../../../../src/application/model-execution/budgets/model-request-budget.js";
import { runWithModelRequestBudget } from "../../../../src/application/model-execution/budgets/model-request-context.js";
import { budgetLanguageModel } from "../../../../src/infrastructure/model-execution/budgets/budgeted-language-model.js";


function model() {
    return new MockLanguageModelV3(
        {
            doGenerate: {
                content: [{ type: "text", text: "Synthetic" }],
                finishReason: { unified: "stop", raw: undefined },
                usage: {
                    inputTokens: { total: 1, noCache: 1, cacheRead: 0, cacheWrite: 0 },
                    outputTokens: { total: 1, text: 1, reasoning: 0 }
                },
                warnings: [],
            }
        }
    );
}


for (const [input, output] of [[-1, 3], [0.5, 1.5], [Number.MAX_SAFE_INTEGER, 1], [undefined, undefined]]) {
    test(
        `malformed usage ${input}, ${output} retains the full reservation`,
        async () => {
            const provider = model();
            const generate = provider.doGenerate.bind(provider);
            provider.doGenerate = async (params) => {
                const result = await generate(params);
                result.usage.inputTokens.total = input;
                result.usage.outputTokens.total = output;
                if (input === undefined && output === undefined)
                    Reflect.deleteProperty(result, "usage");

                return result;
            };
            await runWithModelRequestBudget(
                async () => {
                    const wrapped = budgetLanguageModel(provider);
                    if (typeof wrapped === "string")
                        throw new Error("Expected explicit model");

                    await wrapped.doGenerate({ prompt: [] });
                    const exhaustedPattern = /exhausted/;
                    await assert.rejects(async () => wrapped.doGenerate({ prompt: [] }), exhaustedPattern);
                },
                new ModelRequestBudget({ attempts: 2, corrections: 0, tokens: 8194 })
            );
            assert.equal(provider.doGenerateCalls.length, 1);
        }
    );
}


test(
    "nested SDK callers share parent exhaustion before the provider call",
    async () => {
        const provider = model();
        await runWithModelRequestBudget(
            async () => {
                const wrapped = budgetLanguageModel(provider);
                assert.notEqual(typeof wrapped, "string");
                if (typeof wrapped === "string")
                    throw new Error("Expected explicit model");

                await wrapped.doGenerate({ prompt: [] });
                await runWithModelRequestBudget(
                    async () => {
                        const nested = budgetLanguageModel(provider);
                        if (typeof nested === "string")
                            throw new Error("Expected explicit model");

                        const exhaustedPattern = /exhausted/;
                        await assert.rejects(async () => nested.doGenerate({ prompt: [] }), exhaustedPattern);
                    }
                );
            },
            new ModelRequestBudget({ attempts: 1, corrections: 0, tokens: 10000 })
        );
        assert.equal(provider.doGenerateCalls.length, 1);
    }
);

test(
    "separate scopes do not consume each other's attempts",
    async () => {
        const provider = model();
        await Promise.all(
            [1, 2].map(
                () => runWithModelRequestBudget(
                    async () => {
                        const wrapped = budgetLanguageModel(provider);
                        if (typeof wrapped === "string")
                            throw new Error("Expected explicit model");

                        await wrapped.doGenerate({ prompt: [] });
                    },
                    new ModelRequestBudget({ attempts: 1, corrections: 0, tokens: 10000 })
                )
            )
        );
        assert.equal(provider.doGenerateCalls.length, 2);
    }
);

test(
    "aborted late provider results cannot be returned or refund a reservation",
    async () => {
        const controller = new AbortController();
        const provider = model();
        const generate = provider.doGenerate.bind(provider);
        provider.doGenerate = async (params) => {
            const result = await generate(params);
            controller.abort();
            return result;
        };
        await runWithModelRequestBudget(
            async () => {
                const wrapped = budgetLanguageModel(provider);
                if (typeof wrapped === "string")
                    throw new Error("Expected explicit model");

                await assert.rejects(async () => wrapped.doGenerate({ prompt: [], abortSignal: controller.signal }));
                const exhaustedPattern = /exhausted/;
                await assert.rejects(async () => wrapped.doGenerate({ prompt: [] }), exhaustedPattern);
            },
            new ModelRequestBudget({ attempts: 2, corrections: 0, tokens: 8194 })
        );
        assert.equal(provider.doGenerateCalls.length, 1);
    }
);

test(
    "concurrent streams reserve before invocation and missing finish usage stays charged",
    async () => {
        const provider = new MockLanguageModelV3(
            {
                doStream: async () => ({
                    stream: new ReadableStream(
                        {
                            start(controller) {
                                controller.close();
                            }
                        }
                    ),
                })
            }
        );
        await runWithModelRequestBudget(
            async () => {
                const wrapped = budgetLanguageModel(provider);
                if (typeof wrapped === "string")
                    throw new Error("Expected explicit model");

                const outcomes = await Promise.allSettled([1, 2].map(() => wrapped.doStream({ prompt: [] })));
                assert.equal(outcomes.filter((outcome) => outcome.status === "fulfilled").length, 1);
                for (const outcome of outcomes) {
                    if (outcome.status === "fulfilled")
                        await outcome.value.stream.getReader().read();
                }

                const exhaustedPattern = /exhausted/;
                await assert.rejects(async () => wrapped.doStream({ prompt: [] }), exhaustedPattern);
            },
            new ModelRequestBudget({ attempts: 3, corrections: 0, tokens: 8194 })
        );
        assert.equal(provider.doStreamCalls.length, 1);
    }
);
