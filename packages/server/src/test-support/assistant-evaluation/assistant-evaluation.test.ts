// Product scenario: editorial-workflows.translation-language-clarification

import assert from "node:assert/strict";
import test from "node:test";
import type { EditorialEngine } from "../../application/editorial/engine/editorial-engine.js";
import type { EditorialEngineEvent } from "../../application/editorial/engine/editorial-engine-event.js";
import { evaluationScenarios } from "./evaluation-scenarios.js";
import { runEvaluationScenario } from "./run-evaluation-scenario.js";
import { EvaluationBudget } from "./evaluation-budget.js";
import { createEvaluationExecution } from "./create-evaluation-execution.js";
import { gradeEvaluation } from "./evaluation-assertions.js";
import type { EvaluationResult } from "./evaluation-result.js";

const verifier = { verify: async () => false, verifyReplacement: async () => true };


function fixtureEngine(): EditorialEngine {
    return {
        async *stream(): AsyncIterable<EditorialEngineEvent> {
            yield { type: "completed", responseId: "offline", text: "The record helped." };
        },
        async *streamConversation(): AsyncIterable<EditorialEngineEvent> {
            yield { type: "completed", responseId: "offline", text: "Hello" };
        },
        async *streamAssistant(request, signal): AsyncIterable<EditorialEngineEvent> {
            if (request.message.includes("which language first")) {
                request.onSkillLoaded?.("translation");
                yield { type: "completed", responseId: "offline", text: "Which language should I translate into?" };
                return;
            }

            const find = (id: string) => {
                const tool = request.tools.find((tool) => tool.capability === id);
                assert.ok(tool, `Expected ${id}`);
                return tool;
            };
            if (request.message.includes("ledger is")) {
                await find("find_capabilities").execute({ query: "inspect Article content" }, signal);
                await find("inspect_article").execute({}, signal);
            }

            if (request.initialActiveCapabilities?.includes("generate_proposal"))
                await find("generate_proposal").execute({ operation: "flow_revision" }, signal);

            yield { type: "completed", responseId: "offline", text: "The ledger is a shared repair log." };
        },
    };
}


for (const id of ["discover-article", "transient-read", "explicit-skill", "artifact-failure", "malformed-completion",
    "cancelled-generation", "stale-revision", "conflicting-skill", "selection-proposal", "permanent-read", "clarify-language"]) {
    test(`evaluation retains production completion and persistence: ${id}`, async () => {
        const scenario = evaluationScenarios.find((scenario) => scenario.id === id);
        assert.ok(scenario);
        const result = await runEvaluationScenario(scenario, { engine: fixtureEngine(), verifier,
            liveWorkflow: false, signal: AbortSignal.timeout(10_000) });
        assert.deepEqual(result.checks.filter((check) => !check.pass), []);
        if (scenario.failure === "transient-read")
            assert.equal(result.readAttempts, 2);

        if (scenario.outcome === "artifact") {
            assert.equal(result.artifacts?.length, 1);
            const generatedTextPattern = /The record helped/u;
            assert.match(result.artifacts[0].content, generatedTextPattern);
        }
    });
}

test("explicit translation cannot replace its artifact with a clarification reply", async () => {
    const scenario = evaluationScenarios.find((candidate) => candidate.id === "clarify-language");
    assert.ok(scenario);
    const result = await runEvaluationScenario({ ...scenario, skill: "translation", outcome: "failed", pattern: undefined },
        { engine: fixtureEngine(), verifier, liveWorkflow: false, signal: AbortSignal.timeout(10_000) });
    assert.equal(result.status, "failed");
    assert.ok(result.calls.some((call) => call.capability === "load_skill"));
    assert.equal(result.state.persistedReply, false);
    assert.equal(result.state.artifacts, 0);
});

test("budget reserves in-flight calls and charges unknown failures conservatively", () => {
    const budget = new EvaluationBudget({ dollars: 0.001, inputPerMillion: 1, outputPerMillion: 1,
        maxInputBytes: 1000, maxOutputTokens: 100, maxCalls: 2 });
    const reservation = budget.reserve(800);
    const exhaustedPattern = /budget exhausted/u;
    assert.throws(() => budget.reserve(800), exhaustedPattern);
    budget.settle(reservation);
    assert.equal(budget.usage.unknownCalls, 1);
    assert.equal(budget.usage.reservedDollars, 0);
    assert.equal(budget.usage.estimatedDollars, reservation);
    assert.throws(() => budget.reserve(1000), exhaustedPattern);
});

test("live evaluation rejects missing credentials and prices before provider construction", () => {
    const config = { provider: "openai", model: "fixture", inputPerMillion: 1, outputPerMillion: 1, scenarios: ["no-tool"] };
    const credentialsPattern = /WARPLYN_EVAL_API_KEY/u;
    assert.throws(() => createEvaluationExecution(config, 1, undefined), credentialsPattern);
    assert.throws(() => createEvaluationExecution({ ...config, inputPerMillion: 0 }, 1, "unused"));
    assert.throws(() => new EvaluationBudget({ dollars: NaN, inputPerMillion: 1, outputPerMillion: 1,
        maxInputBytes: 1000, maxOutputTokens: 100, maxCalls: 2 }));
});


test("valid live configuration constructs execution without making a provider call", () => {
    const execution = createEvaluationExecution({ provider: "openai", model: "fixture", inputPerMillion: 0.1,
        outputPerMillion: 0.5, scenarios: ["no-tool"] }, 0.5, "unused-fixture-key");
    assert.equal(execution.config.model, "fixture");
    assert.equal(execution.budget.usage.calls, 0);
});


test("recovery grading accepts the observed factual paraphrase and rejects an unrelated answer", () => {
    for (const scenario of evaluationScenarios.filter((scenario) => ["transient-read", "discover-article"].includes(scenario.id)))
        assertRepairLogGrading(scenario);
});


function assertRepairLogGrading(scenario: typeof evaluationScenarios[number]): void {
    const result: EvaluationResult = { id: scenario.id, mode: "live-workflow", status: "completed", text: "",
        calls: [{ capability: "find_capabilities", input: { query: "read Article" }, status: "completed" },
            { capability: "inspect_article", input: {}, status: "completed" }], discovered: ["inspect_article"], readAttempts: 2,
        generations: 0, state: { unchanged: true, artifacts: 0, persistedReply: true }, checks: [] };
    for (const text of ["The ledger is a shared repair log.", "The ledger is a shared log of repairs.",
        "The ledger is a shared log for recording repairs."])
        assert.deepEqual(gradeEvaluation(scenario, { ...result, text }).filter((check) => !check.pass), []);

    const unrelated = gradeEvaluation(scenario, { ...result, text: "The ledger contains financial payments." });
    assert.equal(unrelated.find((check) => check.name === "response format/content")?.pass, false);
}
