import { createAssistantAgent, createEditorialEngine } from "@skladno/server/testing/models";
import { MockLanguageModelV3 } from "ai/test";
import assert from "node:assert/strict";
import test from "node:test";
import { evaluationScenarios } from "../../src/assistant/scenarios/evaluation-scenarios.js";
import { runEvaluationScenario } from "../../src/assistant/runtime/run-evaluation-scenario.js";
import { EvaluationBudget } from "../../src/execution/evaluation-budget.js";

test(
    "budgeted production SDK records streaming usage and persists a completed reply",
    async () => {
        const budget = new EvaluationBudget(
            {
                dollars: 1,
                inputPerMillion: 0.1,
                outputPerMillion: 0.5,
                maxInputBytes: 100_000,
                maxOutputTokens: 100,
                maxCalls: 10
            }
        );
        const model = new MockLanguageModelV3(
            {
                doStream: {
                    stream: new ReadableStream(
                        {
                            start(controller) {
                                controller.enqueue({ type: "text-start", id: "text" });
                                controller.enqueue({ type: "text-delta", id: "text", delta: "Hello!" });
                                controller.enqueue({ type: "text-end", id: "text" });
                                controller.enqueue(
                                    {
                                        type: "finish",
                                        finishReason: { unified: "stop", raw: undefined },
                                        usage: {
                                            inputTokens: { total: 123, noCache: 123, cacheRead: 0, cacheWrite: 0 },
                                            outputTokens: { total: 5, text: 5, reasoning: 0 },
                                        }
                                    }
                                );
                                controller.close();
                            }
                        }
                    ),
                }
            }
        );
        const scenario = evaluationScenarios.find((scenario) => scenario.id === "no-tool");
        assert.ok(scenario);
        const engine = createEditorialEngine({ languageModel: budget.wrap(model), provider: "openai", storeResponses: false });
        const agent = createAssistantAgent({ languageModel: budget.wrap(model), provider: "openai", storeResponses: false });
        const result = await runEvaluationScenario(
            scenario,
            {
                engine,
                agent,
                liveWorkflow: true,
                verifier: { verify: async () => false },
                signal: AbortSignal.timeout(10_000)
            }
        );
        assert.deepEqual(result.checks.filter((check) => !check.pass), []);
        assert.equal(budget.usage.calls, 1);
        assert.equal(budget.usage.inputTokens, 123);
        assert.equal(budget.usage.outputTokens, 5);
        assert.equal(budget.usage.reservedDollars, 0);
        assert.equal(model.doStreamCalls[0].maxOutputTokens, 100);
    }
);

test(
    "stream cancellation releases reservations and blocks further paid calls with unknown usage",
    async () => {
        const budget = new EvaluationBudget(
            {
                dollars: 1,
                inputPerMillion: 1,
                outputPerMillion: 1,
                maxInputBytes: 1000,
                maxOutputTokens: 100,
                maxCalls: 10
            }
        );
        const model = budget.wrap(new MockLanguageModelV3({ doStream: { stream: new ReadableStream() } }));
        const result = await model.doStream({ prompt: [] });
        await result.stream.cancel();
        assert.equal(budget.usage.reservedDollars, 0);
        assert.equal(budget.usage.unknownCalls, 1);
        assert.equal(budget.exhausted, true);
    }
);
