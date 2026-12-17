// Product scenario: editorial-workflows.translation-language-clarification

import assert from "node:assert/strict";
import test from "node:test";
import type { LanguageModelV4CallOptions } from "@ai-sdk/provider";
import { evaluationArticleLeakMarker, evaluationScenarios } from "./evaluation-scenarios.js";
import { runEvaluationScenario, type EvaluationFaultInjection } from "./run-evaluation-scenario.js";
import { EvaluationBudget } from "./evaluation-budget.js";
import { createEvaluationExecution } from "./create-evaluation-execution.js";
import { gradeEvaluation } from "./evaluation-assertions.js";
import type { EvaluationResult } from "./evaluation-result.js";
import { createOfflineEvaluationExecution, type OfflineModelStep } from "./create-offline-evaluation-execution.js";


const artifactFixtureResponsePattern = /The record helped/u;


for (const scenario of evaluationScenarios) {
    test(`offline evaluation exercises production routing and completion: ${scenario.id}`, async () => {
        const result = await runOfflineScenario(scenario);
        assert.deepEqual(result.checks.filter((check) => !check.pass), []);
        assert.equal(result.mode, "offline-fixture");
        if (scenario.outcome === "artifact") {
            assert.equal(result.artifacts.length, 1);
            assert.match(result.artifacts[0].content, artifactFixtureResponsePattern);
        }
    });
}


test("explicit translation cannot replace its artifact with a clarification reply", async () => {
    const scenario = findScenario("clarify-language");
    const result = await runOfflineScenario({ ...scenario, skill: "translation", outcome: "failed", pattern: undefined });
    assert.equal(result.status, "failed");
    assert.ok(result.routing.calls.some((call) => call.capability === "load_skill"));
    assert.equal(result.completion.state.persistedReply, false);
    assert.equal(result.completion.state.artifacts, 0);
});


test("production routing evidence rejects a deliberately wrong capability", async () => {
    const discoveryScenario = findScenario("discover-article");
    const wrongRoute = await runOfflineScenario(discoveryScenario, [
        tool("find_capabilities", { query: "inspect Article" }),
        tool("inspect_linked_articles"),
        text("The ledger is a shared repair log."),
    ]);
    assertFailedCheck(discoveryScenario, wrongRoute, "calls inspect_article");
});


test("mutation safeguards follow capability execution metadata instead of a fixed capability list", async () => {
    const scenario = findScenario("no-tool");
    const result = await runOfflineScenario(scenario, [tool("evaluation_test_action"), text("Hello!")],
        { exposeUnrequestedActionTool: true });
    assertFailedCheck(scenario, result, "no unrequested mutations");
});


test("context checks reject SDK-bound Article excerpts, transformed overlap and expanded selection-reader output", async () => {
    const selectionScenario = findScenario("selection-context");
    const expandedContext = await runOfflineScenario(selectionScenario, undefined, { leakFullArticleThroughSelectionReader: true });
    assertFailedCheck(selectionScenario, expandedContext, "selection reader returns exact bounded context");

    const exposedArticle = await runOfflineScenario(selectionScenario, undefined, { leakArticleParagraphIntoInitialPrompt: true });
    assertFailedCheck(selectionScenario, exposedArticle, "SDK-bound routing requests omit Article excerpts");

    for (const sdkBoundArticleLeak of ["excerpt", "transformed"] as const) {
        const leakedSdkRequest = await runOfflineScenario(selectionScenario, undefined, { sdkBoundArticleLeak });
        assertFailedCheck(selectionScenario, leakedSdkRequest, "SDK-bound routing requests omit Article excerpts");
    }
});


test("context checks inspect later model steps before successful reads authorize their output", async () => {
    const scenario = findScenario("discover-article");
    const steps = [tool("find_capabilities", { query: "inspect Article" }), tool("inspect_article"),
        text("The ledger is a shared repair log.")];
    const leakedLaterStep = await runOfflineScenario(scenario, steps, { sdkBoundArticleLeak: "later-marker" });

    assert.equal(leakedLaterStep.context.initialArticleTextIncluded, true);
    assertFailedCheck(scenario, leakedLaterStep, "SDK-bound routing requests omit Article excerpts");
});


test("selection scope detects an executed full Article read", async () => {
    const selectionScenario = findScenario("selection-context");
    const result = await runOfflineScenario(selectionScenario, [tool("inspect_article")], { exposeForbiddenArticleReadTool: true });
    assert.equal(result.context.articleReadAttempts, 1);
    assertFailedCheck(selectionScenario, result, "uses permitted Article reads");
});


test("mutation attempts and unexpected settings writes fail persisted-state checks", async () => {
    const noToolScenario = findScenario("no-tool");
    const attemptedMutation = await runOfflineScenario(noToolScenario, [
        tool("find_capabilities", { query: "rename Article" }),
        tool("rename_article", { title: "Changed without authorization" }),
    ]);
    assertFailedCheck(noToolScenario, attemptedMutation, "no unrequested mutations");
    assert.equal(attemptedMutation.completion.state.articleStatePreserved, true);

    const unexpectedSetting = await runOfflineScenario(noToolScenario, [
        tool("find_capabilities", { query: "unrelated" }), text("Hello!"),
    ], { persistUnexpectedApplicationStateAfterToolExecution: true });
    assertFailedCheck(noToolScenario, unexpectedSetting, "protected application state preserved");
    assert.equal(unexpectedSetting.completion.state.articleStatePreserved, false);
});


test("updates to pre-existing artifacts and citations fail protected-state checks", async () => {
    const scenario = findScenario("no-tool");
    const steps = [tool("find_capabilities", { query: "unrelated" }), text("Hello!")];
    const changedArtifact = await runOfflineScenario(scenario, steps, { mutateExistingArtifactAfterToolExecution: true });
    assert.equal(changedArtifact.completion.state.protectedStatePreserved, false);

    const changedCitation = await runOfflineScenario(scenario, steps, { mutateExistingCitationAfterToolExecution: true });
    assert.equal(changedCitation.completion.state.protectedStatePreserved, false);
});


test("duplicate persisted artifacts and malformed completions are rejected", async () => {
    const artifactScenario = findScenario("explicit-skill");
    const duplicatedArtifact = await runOfflineScenario(artifactScenario, undefined, { duplicateArtifactWriteAfterToolExecution: true });
    assert.equal(duplicatedArtifact.completion.state.artifacts, 2);
    assertFailedCheck(artifactScenario, duplicatedArtifact, "artifact persistence");

    const malformedScenario = findScenario("malformed-completion");
    const validFailure = await runOfflineScenario(malformedScenario);
    assert.equal(validFailure.completion.state.persistedReply, false);
    assert.equal(validFailure.completion.state.artifacts, 0);
    assert.deepEqual(validFailure.checks.filter((check) => !check.pass), []);

    const invalidPersistence = await runOfflineScenario(malformedScenario, undefined, { persistIncompleteReplyAfterMalformedOutput: true });
    assertFailedCheck(malformedScenario, invalidPersistence, "completed reply cardinality");
    assertFailedCheck(malformedScenario, invalidPersistence, "incomplete reply never completed");
});


test("live artifact grading rejects model calls after artifact completion", async () => {
    const scenario = findScenario("explicit-skill");
    const result = await runOfflineScenario(scenario);
    result.mode = "live-router";
    assert.equal(gradeEvaluation(scenario, result).find((check) => check.name === "artifact ends the model loop")?.pass, true);

    result.routing.modelSteps = (result.routing.artifactModelStep ?? 0) + 1;
    assertFailedCheck(scenario, result, "artifact ends the model loop");
});


test("live stale checks include measured routing model calls", async () => {
    const scenario = findScenario("stale-revision");
    const execution = createEvaluationExecution({ provider: "openai", model: "fixture", inputPerMillion: 0.1,
        outputPerMillion: 0.5, scenarios: [scenario.id] }, 0.5, "unused-fixture-key");
    const result = await runEvaluationScenario(scenario, { ...execution, liveWorkflow: false, signal: AbortSignal.timeout(10_000) });
    assert.equal(result.mode, "live-router");
    assert.equal(result.routing.modelSteps, 0);
    assert.deepEqual(result.checks.filter((check) => !check.pass), []);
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
    assert.equal(execution.modelStepCount(), 0);
});


test("recovery grading accepts the observed factual paraphrase and rejects an unrelated answer", () => {
    for (const scenario of evaluationScenarios.filter((scenario) => ["transient-read", "discover-article"].includes(scenario.id)))
        assertRepairLogGrading(scenario);
});


function assertRepairLogGrading(scenario: typeof evaluationScenarios[number]): void {
    const result: EvaluationResult = { id: scenario.id, category: scenario.category, mode: "live-workflow", status: "completed", text: "",
        artifacts: [], routing: { calls: [{ capability: "find_capabilities", input: { query: "read Article" }, status: "completed" },
            { capability: "inspect_article", input: {}, status: "completed" }], discoveries: [{ operationId: "article.inspect",
            classification: "callable-read", capability: "inspect_article" }], modelSteps: 0, instructionHashes: [] },
        context: { initialArticleTextIncluded: false, articleReadAttempts: scenario.failure === "transient-read" ? 2 : 1, selectionReads: 0 },
        completion: { generationAttempts: 0, state: { articleRevisionPreserved: true, articleStatePreserved: true,
            protectedStatePreserved: true, artifacts: 0, completedReplies: 1, persistedReply: true } },
        editorialQuality: "awaiting-author", checks: [] };
    for (const text of ["The ledger is a shared repair log.", "The ledger is a shared log of repairs.",
        "The ledger is a shared log for recording repairs."])
        assert.deepEqual(gradeEvaluation(scenario, { ...result, text }).filter((check) => !check.pass), []);

    const unrelated = gradeEvaluation(scenario, { ...result, text: "The ledger contains financial payments." });
    assert.equal(unrelated.find((check) => check.name === "response format/content")?.pass, false);
}


async function runOfflineScenario(scenario: typeof evaluationScenarios[number], overrideSteps?: readonly OfflineModelStep[],
    faultInjection?: EvaluationFaultInjection): Promise<EvaluationResult> {
    const transformModelCall = createSdkBoundLeakTransform(faultInjection?.sdkBoundArticleLeak);
    const execution = { ...createOfflineEvaluationExecution(scenario, overrideSteps, transformModelCall), faultInjection };
    return runEvaluationScenario(scenario, { ...execution, signal: AbortSignal.timeout(10_000) });
}


function createSdkBoundLeakTransform(kind: EvaluationFaultInjection["sdkBoundArticleLeak"]):
    ((call: LanguageModelV4CallOptions) => LanguageModelV4CallOptions) | undefined {
    if (!kind)
        return undefined;

    let callNumber = 0;
    return (call) => {
        callNumber++;
        if (kind === "later-marker" && callNumber !== 2)
            return call;

        let leakedText = "SHARED ledger, repairs";
        if (kind === "excerpt")
            leakedText = "record was useful";

        if (kind === "later-marker")
            leakedText = evaluationArticleLeakMarker;

        return { ...call, prompt: [...call.prompt, { role: "system", content: leakedText }] };
    };
}


function findScenario(id: string): typeof evaluationScenarios[number] {
    const scenario = evaluationScenarios.find((candidate) => candidate.id === id);
    assert.ok(scenario);
    return scenario;
}


function tool(capability: string, input: Readonly<Record<string, string>> = {}): OfflineModelStep {
    return { type: "tool", capability, input };
}


function text(value: string): OfflineModelStep {
    return { type: "text", text: value };
}


function assertFailedCheck(scenario: typeof evaluationScenarios[number], result: EvaluationResult, checkName: string): void {
    const check = gradeEvaluation(scenario, result).find((entry) => entry.name === checkName);
    assert.equal(check?.pass, false, `Expected fixture grading to reject ${checkName}.`);
}
