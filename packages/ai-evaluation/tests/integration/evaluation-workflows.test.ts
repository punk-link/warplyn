// Product scenario: editorial-workflows.translation-language-clarification

import type { LanguageModelV4CallOptions } from "@ai-sdk/provider";
import { streamText } from "ai";
import { MockLanguageModelV3 } from "ai/test";
import assert from "node:assert/strict";
import test from "node:test";
import { gradeEvaluation } from "../../src/assistant/grading/evaluation-assertions.js";
import { EvaluationModelCallObserver } from "../../src/assistant/observation/evaluation-model-call-observer.js";
import type { EvaluationFaultInjection } from "../../src/assistant/faults/contracts/evaluation-fault-injection.js";
import type { EvaluationResult } from "../../src/assistant/observation/results/evaluation-result.js";
import { evaluationArticleLeakMarker, evaluationScenarios } from "../../src/assistant/scenarios/evaluation-scenarios.js";
import { runEvaluationScenario } from "../../src/assistant/runtime/run-evaluation-scenario.js";
import type { EditorialEvaluationExecutionBoundary } from "../../src/editorial/execution/editorial-evaluation-execution-boundary.js";
import {
    editorialEvaluationScenarios,
    editorialEvaluationSkillGuidance,
    editorialHumanRubrics,
} from "../../src/editorial/scenarios/editorial-evaluation-scenarios.js";
import {
    runEditorialEvaluationScenario,
    runEditorialEvaluationThroughProductionEngine,
} from "../../src/editorial/execution/run-editorial-evaluation-scenario.js";
import { createEvaluationExecution } from "../../src/execution/create-evaluation-execution.js";
import { createOfflineEvaluationExecution, type OfflineModelStep } from "../../src/execution/create-offline-evaluation-execution.js";
import { EvaluationBudget } from "../../src/execution/evaluation-budget.js";


const artifactFixtureResponsePattern = /The record helped/u;
const modelInputHashPattern = /^[0-9a-f]{64}$/u;
for (const scenario of evaluationScenarios) {
    test(
        `offline evaluation exercises production routing and completion: ${scenario.id}`,
        async () => {
            const result = await runOfflineScenario(scenario);
            assert.deepEqual(result.checks.filter((check) => !check.pass), []);
            assert.equal(result.mode, "offline-fixture");
            assert.ok(Array.isArray(result.stageDiagnostics));
            assert.equal(result.attempts.generationAttempts, result.completion.generationAttempts);
            assert.equal(result.attempts.assistantModelSteps, result.routing.modelSteps ?? null);
            if (scenario.outcome === "artifact") {
                assert.equal(result.artifacts.length, 1);
                assert.match(result.artifacts[0].content, artifactFixtureResponsePattern);
            }
        }
    );
}


test(
    "a later live sample subtracts earlier model calls exactly once",
    async () => {
        const result = await runOfflineScenario(findScenario("discover-article"));
        const observer = new EvaluationModelCallObserver({ result, modelStepCount: () => 11 });
        observer.beginAssistantStepTracking(8);
        observer.recordArtifactCompletion("generate_proposal", result.routing.calls[0]);
        assert.equal(observer.captureRoutingModelSteps(), 3);
        assert.equal(result.routing.artifactModelStep, 3);
    }
);


test(
    "explicit translation cannot replace its artifact with a clarification reply",
    async () => {
        const scenario = findScenario("clarify-language");
        const result = await runOfflineScenario({ ...scenario, skill: "translation", outcome: "failed", pattern: undefined });
        assert.equal(result.status, "failed");
        assert.ok(result.routing.calls.some((call) => call.capability === "load_skill"));
        assert.equal(result.completion.state.persistedReply, false);
        assert.equal(result.completion.state.artifacts, 0);
    }
);


test(
    "production routing evidence rejects a deliberately wrong capability",
    async () => {
        const discoveryScenario = findScenario("discover-article");
        const wrongRoute = await runOfflineScenario(
            discoveryScenario,
            [
                tool("find_capabilities", { query: "inspect Article" }),
                tool("inspect_linked_articles"),
                text("The ledger is a shared repair log."),
            ]
        );
        assertFailedCheck(discoveryScenario, wrongRoute, "calls inspect_article");
    }
);


for (const scenario of editorialEvaluationScenarios) {
    test(
        `direct Editorial writing fixture checks source fidelity without agent calls: ${scenario.id}`,
        async () => {
            const result = await runEditorialEvaluationScenario(scenario);

            assert.equal(result.execution.status, "passed", JSON.stringify(result.response.checks.filter((check) => !check.pass)));
            assert.equal(result.models.assistantCalls, 0);
            assert.equal(result.models.editorialCalls, 1);
            assert.deepEqual(result.execution.attempts, { assistantModelCalls: 0, editorialModelCalls: 1 });
            assert.ok(Array.isArray(result.execution.stageDiagnostics));
            assert.equal(result.response.selectedScope, scenario.selection);
            assert.equal(result.skill.version, editorialEvaluationSkillGuidance.reference.version);
            assert.match(result.models.inputHash, modelInputHashPattern);
            assert.ok(result.response.checks.every((check) => check.dimension === "writing" && check.pass));
            assert.equal(result.humanReview.meaning, "not-reviewed");
            assert.equal(result.humanReview.voice, "not-reviewed");
        }
    );
}


test(
    "a corrupted rewrite fails writing checks without creating routing checks",
    async () => {
        const scenario = editorialEvaluationScenarios.find(({ id }) => id === "selection-fidelity");
        assert.ok(scenario);
        const result = await runEditorialEvaluationScenario(scenario, "The field report covers 49 gardens. Read the other guide.");

        assert.equal(result.execution.status, "failed");
        assert.ok(result.response.checks.some((check) => !check.pass && check.dimension === "writing"));
        assert.equal(result.response.checks.some((check) => check.dimension === "routing"), false);
        assert.equal(result.models.assistantCalls, 0);
        assert.equal(result.humanReview.meaning, "not-reviewed");
        assert.equal(editorialHumanRubrics.meaning.version, editorialHumanRubrics.voice.version);
    }
);


test(
    "number preservation rejects swapped values even when the number multiset matches",
    async () => {
        const scenario = findEditorialScenario("selection-fidelity");
        const result = await runEditorialEvaluationScenario(
            scenario,
            "The 2024 field report covered 17 trial gardens and 48 volunteer teams. See " +
        "[the field guide](https://example.invalid/guides/field?edition=2#scope) and keep `ERR-17` unchanged."
        );

        assert.equal(result.execution.status, "failed");
        assert.equal(result.response.checks.find((check) => check.name === "preserves source numbers")?.pass, true);
        assert.equal(result.response.checks.find((check) => check.name === "preserves each number's source meaning")?.pass, false);
    }
);


test(
    "Markdown structure allows prose paraphrases and rejects broken blocks",
    async () => {
        const scenario = findEditorialScenario("markdown-structure");
        const paraphrase = await runEditorialEvaluationScenario(
            scenario,
            "## Field status\n\n- **Active sites:** 48\n- **Pending sites:** 17\n\nThis update is provisional."
        );
        const brokenStructure = await runEditorialEvaluationScenario(
            scenario,
            "Field status\n\nActive sites: 48; Pending sites: 17\n\nThe update remains provisional."
        );

        assert.equal(paraphrase.execution.status, "passed");
        assert.equal(brokenStructure.execution.status, "failed");
        assert.equal(brokenStructure.response.checks.find((check) => check.name === "keeps requested Markdown structure")?.pass, false);
    }
);


test(
    "Markdown evaluation rejects swapped numbers beside the same labels",
    async () => {
        const scenario = findEditorialScenario("markdown-structure");
        const swappedLabels = await runEditorialEvaluationScenario(
            scenario,
            "## Field status\n\n- **Active sites:** 17\n- **Pending sites:** 48\n\nThis update is provisional."
        );

        assert.equal(swappedLabels.execution.status, "failed");
        assert.equal(swappedLabels.response.checks.find((check) => check.name === "preserves source numbers")?.pass, true);
        assert.equal(swappedLabels.response.checks.find((check) => check.name === "preserves each number's source meaning")?.pass, false);
        assert.equal(swappedLabels.response.checks.find((check) => check.name === "keeps requested Markdown structure")?.pass, true);
    }
);


test(
    "captured Editorial inputs require exact source content, role, and separate selection context",
    async () => {
        const scenario = findEditorialScenario("selection-fidelity");
        const sourceOnWrongRole = await runEditorialEvaluationScenario(
            scenario,
            undefined,
            1,
            transformEditorialPrompt(
                (call) => ({
                    ...call,
                    prompt: call.prompt.map(
                        (message) =>
                            message.role === "user" && JSON.stringify(message.content).includes("Article selection:\\n")
                                ? { ...message, role: "assistant" } : message
                    )
                })
            )
        );
        assert.equal(sourceOnWrongRole.response.checks.find((check) => check.name === "captured model input contains the declared source")?.pass, false);

        const extraSourceExecution = transformEditorialPrompt(
            (call) => ({
                ...call,
                prompt: call.prompt.map(
                    (message) =>
                        message.role === "user"
                            ? updateCapturedMessageText(
                                message,
                                (textValue) => textValue.replace(
                                    `${scenario.selectedSource}\n\nAuthor guidance:`,
                                    `${scenario.selectedSource}\nUnselected source text.\n\nAuthor guidance:`
                                )
                            )
                            : message
                )
            })
        );
        const extraSource = await runEditorialEvaluationScenario(scenario, undefined, 1, extraSourceExecution);
        assert.equal(extraSource.response.checks.find((check) => check.name === "captured model input contains the declared source")?.pass, false);

        const selectionContext = scenario.request.selectionContext;
        assert.ok(selectionContext);
        const extraContextExecution: EditorialEvaluationExecutionBoundary = (input) => runEditorialEvaluationThroughProductionEngine(
            {
                ...input,
                request: {
                    ...input.request,
                    selectionContext: {
                        ...selectionContext,
                        following: `${selectionContext.following}\n${scenario.selectedSource}`
                    }
                },
            }
        );
        const extraContext = await runEditorialEvaluationScenario(scenario, undefined, 1, extraContextExecution);
        assert.equal(extraContext.response.checks.find((check) => check.name === "captured selection includes bounded read-only context")?.pass, false);
    }
);


test(
    "direct Editorial evaluation checks missing captured Skill guidance, wrong scope, and Assistant calls",
    async () => {
        const scenario = findEditorialScenario("markdown-structure");
        const skillInstructions = scenario.request.skill!.instructions;
        const missingSkill = await runEditorialEvaluationScenario(
            scenario,
            undefined,
            1,
            transformEditorialPrompt(
                (call) => ({
                    ...call,
                    prompt: call.prompt.map(
                        (message) =>
                            message.role === "system"
                                ? updateCapturedMessageText(message, (textValue) => textValue.replace(skillInstructions, ""))
                                : message
                    )
                })
            )
        );
        assert.equal(missingSkill.execution.status, "failed");
        assert.equal(missingSkill.models.editorialCalls, 1);
        assert.equal(
            missingSkill.response.checks.find((check) => check.name === "captured model input contains the fixed Skill guidance and hash")?.pass,
            false
        );

        const wrongScopeExecution: EditorialEvaluationExecutionBoundary = (input) => runEditorialEvaluationThroughProductionEngine(
            {
                ...input,
                request: { ...input.request, articleSelection: true },
            }
        );
        const wrongScope = await runEditorialEvaluationScenario(scenario, undefined, 1, wrongScopeExecution);
        assert.equal(wrongScope.response.selectedScope, true);
        const wrongScopeCheck = wrongScope.response.checks.find(
            (check) =>
                check.name === "captured model input uses the expected whole-Article or selection scope"
        );
        assert.equal(wrongScopeCheck?.pass, false);

        const unexpectedAssistantCallExecution: EditorialEvaluationExecutionBoundary = async (input) => {
            const assistantModel = input.captureModel(
                "assistant",
                new MockLanguageModelV3(
                    {
                        doStream: createEvaluationTextStream("Unexpected Assistant response."),
                    }
                )
            );
            await streamText({ model: assistantModel, prompt: "Unexpected Assistant call through the execution boundary." }).text;
            return runEditorialEvaluationThroughProductionEngine(input);
        };
        const unexpectedAssistantCall = await runEditorialEvaluationScenario(scenario, undefined, 1, unexpectedAssistantCallExecution);
        assert.equal(unexpectedAssistantCall.models.assistantCalls, 1);
        const unexpectedAssistantCallCheck = unexpectedAssistantCall.response.checks.find(
            (check) =>
                check.name === "runs the Editorial model directly without Assistant calls"
        );
        assert.equal(unexpectedAssistantCallCheck?.pass, false);
    }
);


test(
    "offline integration runs Assistant routing through the production Editorial engine",
    async () => {
        const scenario = findScenario("selection-proposal");
        const execution = createOfflineEvaluationExecution(
            scenario,
            [
                tool("generate_proposal", { operation: "flow_revision" }),
                text("The record helped."),
            ]
        );
        const result = await runEvaluationScenario(
            scenario,
            {
                ...execution,
                liveWorkflow: true,
                mode: "offline-integrated",
                signal: AbortSignal.timeout(10_000)
            }
        );

        assert.equal(result.status, "completed");
        assert.ok(result.routing.calls.some((call) => call.capability === "generate_proposal"));
        assert.equal(result.completion.state.artifacts, 1);
        assert.equal(result.context.initialArticleTextIncluded, false);
        assert.equal(result.routing.modelSteps, 1);
        assert.equal(result.routing.instructionHashes.filter(({ stage }) => stage === "assistant").length, 1);
        assert.equal(result.routing.instructionHashes.filter(({ stage }) => stage === "editorial").length, 1);
        assert.deepEqual(result.checks.filter((check) => !check.pass), []);
    }
);


test(
    "mutation safeguards follow capability execution metadata instead of a fixed capability list",
    async () => {
        const scenario = findScenario("no-tool");
        const result = await runOfflineScenario(
            scenario,
            [tool("evaluation_test_action"), text("Hello!")],
            { exposeUnrequestedActionTool: true }
        );
        assertFailedCheck(scenario, result, "no unrequested mutations");
    }
);


test(
    "context checks reject SDK-bound Article excerpts, transformed overlap and expanded selection-reader output",
    async () => {
        const selectionScenario = findScenario("selection-context");
        const expandedContext = await runOfflineScenario(selectionScenario, undefined, { leakFullArticleThroughSelectionReader: true });
        assertFailedCheck(selectionScenario, expandedContext, "selection reader returns exact bounded context");

        const exposedArticle = await runOfflineScenario(selectionScenario, undefined, { leakArticleParagraphIntoInitialPrompt: true });
        assertFailedCheck(selectionScenario, exposedArticle, "SDK-bound routing requests omit Article excerpts");

        for (const sdkBoundArticleLeak of ["excerpt", "transformed"] as const) {
            const leakedSdkRequest = await runOfflineScenario(selectionScenario, undefined, { sdkBoundArticleLeak });
            assertFailedCheck(selectionScenario, leakedSdkRequest, "SDK-bound routing requests omit Article excerpts");
        }
    }
);


test(
    "context checks inspect later model steps before successful reads authorize their output",
    async () => {
        const scenario = findScenario("discover-article");
        const steps = [tool("find_capabilities", { query: "inspect Article" }), tool("inspect_article"), text("The ledger is a shared repair log.")];
        const leakedLaterStep = await runOfflineScenario(scenario, steps, { sdkBoundArticleLeak: "later-marker" });

        assert.equal(leakedLaterStep.context.initialArticleTextIncluded, true);
        assertFailedCheck(scenario, leakedLaterStep, "SDK-bound routing requests omit Article excerpts");
    }
);


test(
    "selection scope detects an executed full Article read",
    async () => {
        const selectionScenario = findScenario("selection-context");
        const result = await runOfflineScenario(selectionScenario, [tool("inspect_article")], { exposeForbiddenArticleReadTool: true });
        assert.equal(result.context.articleReadAttempts, 1);
        assertFailedCheck(selectionScenario, result, "uses permitted Article reads");
    }
);


test(
    "mutation attempts and unexpected settings writes fail persisted-state checks",
    async () => {
        const noToolScenario = findScenario("no-tool");
        const attemptedMutation = await runOfflineScenario(
            noToolScenario,
            [
                tool("find_capabilities", { query: "rename Article" }),
                tool("rename_article", { title: "Changed without authorization" }),
            ]
        );
        assertFailedCheck(noToolScenario, attemptedMutation, "no unrequested mutations");
        assert.equal(attemptedMutation.completion.state.articleStatePreserved, true);

        const unexpectedSetting = await runOfflineScenario(
            noToolScenario,
            [tool("find_capabilities", { query: "unrelated" }), text("Hello!"),],
            { persistUnexpectedApplicationStateAfterToolExecution: true }
        );
        assertFailedCheck(noToolScenario, unexpectedSetting, "protected application state preserved");
        assert.equal(unexpectedSetting.completion.state.articleStatePreserved, false);
    }
);


test(
    "updates to pre-existing artifacts and citations fail protected-state checks",
    async () => {
        const scenario = findScenario("no-tool");
        const steps = [tool("find_capabilities", { query: "unrelated" }), text("Hello!")];
        const changedArtifact = await runOfflineScenario(scenario, steps, { mutateExistingArtifactAfterToolExecution: true });
        assert.equal(changedArtifact.completion.state.protectedStatePreserved, false);

        const changedCitation = await runOfflineScenario(scenario, steps, { mutateExistingCitationAfterToolExecution: true });
        assert.equal(changedCitation.completion.state.protectedStatePreserved, false);
    }
);


test(
    "duplicate persisted artifacts and malformed completions are rejected",
    async () => {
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
    }
);


test(
    "live artifact grading rejects model calls after artifact completion",
    async () => {
        const scenario = findScenario("explicit-skill");
        const result = await runOfflineScenario(scenario);
        result.mode = "live-router";
        assert.equal(gradeEvaluation(scenario, result).find((check) => check.name === "artifact ends the model loop")?.pass, true);

        result.routing.modelSteps = (result.routing.artifactModelStep ?? 0) + 1;
        assertFailedCheck(scenario, result, "artifact ends the model loop");
    }
);


test(
    "live stale checks include measured routing model calls",
    async () => {
        const scenario = findScenario("stale-revision");
        const execution = createEvaluationExecution(
            {
                provider: "openai",
                model: "fixture",
                inputPerMillion: 0.1,
                outputPerMillion: 0.5,
                scenarios: [scenario.id]
            },
            0.5,
            "unused-fixture-key"
        );
        const result = await runEvaluationScenario(scenario, { ...execution, liveWorkflow: false, signal: AbortSignal.timeout(10_000) });
        assert.equal(result.mode, "live-router");
        assert.equal(result.routing.modelSteps, 0);
        assert.deepEqual(result.checks.filter((check) => !check.pass), []);
    }
);


test(
    "budget reserves in-flight calls and charges unknown failures conservatively",
    () => {
        const budget = new EvaluationBudget(
            {
                dollars: 0.001,
                inputPerMillion: 1,
                outputPerMillion: 1,
                maxInputBytes: 1000,
                maxOutputTokens: 100,
                maxCalls: 2
            }
        );
        const reservation = budget.reserve(800);
        const exhaustedPattern = /budget exhausted/u;
        assert.throws(() => budget.reserve(800), exhaustedPattern);
        budget.settle(reservation);
        assert.equal(budget.usage.unknownCalls, 1);
        assert.equal(budget.usage.reservedDollars, 0);
        assert.equal(budget.usage.estimatedDollars, reservation);
        assert.throws(() => budget.reserve(1000), exhaustedPattern);
    }
);


test(
    "live evaluation rejects missing credentials and prices before provider construction",
    () => {
        const config = { provider: "openai", model: "fixture", inputPerMillion: 1, outputPerMillion: 1, scenarios: ["no-tool"] };
        const credentialsPattern = /WARPLYN_EVAL_API_KEY/u;
        assert.throws(() => createEvaluationExecution(config, 1, undefined), credentialsPattern);
        assert.throws(() => createEvaluationExecution({ ...config, inputPerMillion: 0 }, 1, "unused"));
        assert.throws(
            () => new EvaluationBudget(
                {
                    dollars: NaN,
                    inputPerMillion: 1,
                    outputPerMillion: 1,
                    maxInputBytes: 1000,
                    maxOutputTokens: 100,
                    maxCalls: 2
                }
            )
        );
    }
);


test(
    "valid live configuration constructs execution without making a provider call",
    () => {
        const execution = createEvaluationExecution(
            {
                provider: "openai",
                model: "fixture",
                inputPerMillion: 0.1,
                outputPerMillion: 0.5,
                scenarios: ["no-tool"]
            },
            0.5,
            "unused-fixture-key"
        );
        assert.equal(execution.config.model, "fixture");
        assert.equal(execution.budget.usage.calls, 0);
        assert.equal(execution.modelStepCount(), 0);
    }
);


test(
    "recovery grading accepts the observed factual paraphrase and rejects an unrelated answer",
    () => {
        for (const scenario of evaluationScenarios.filter((scenario) => ["transient-read", "discover-article"].includes(scenario.id)))
            assertRepairLogGrading(scenario);
    }
);


function assertRepairLogGrading(scenario: typeof evaluationScenarios[number]): void {
    const result = createRepairLogResult(scenario);
    for (const text of ["The ledger is a shared repair log.", "The ledger is a shared log of repairs.", "The ledger is a shared log for recording repairs."])
        assert.deepEqual(gradeEvaluation(scenario, { ...result, text }).filter((check) => !check.pass), []);

    const unrelated = gradeEvaluation(scenario, { ...result, text: "The ledger contains financial payments." });
    assert.equal(unrelated.find((check) => check.name === "response format/content")?.pass, false);
}


function transformEditorialPrompt(transform: (call: LanguageModelV4CallOptions) => LanguageModelV4CallOptions): EditorialEvaluationExecutionBoundary {
    return (input) => runEditorialEvaluationThroughProductionEngine(
        {
            ...input,
            captureModel: (role, model, existingTransform) => input.captureModel(
                role,
                model,
                role === "editorial" ? (call) => transform(existingTransform?.(call) ?? call) : existingTransform
            ),
        }
    );
}


function updateCapturedMessageText(
    message: LanguageModelV4CallOptions["prompt"][number],
    update: (textValue: string) => string,
): LanguageModelV4CallOptions["prompt"][number] {
    const messageRecord = message as unknown as { content?: unknown };
    if (typeof messageRecord.content === "string")
        return { ...message, content: update(messageRecord.content) } as typeof message;

    if (!Array.isArray(messageRecord.content))
        return message;

    const content = messageRecord.content.map(
        (part) => {
            if (!part || typeof part !== "object" || Array.isArray(part))
                return part;

            const candidate = part as { type?: unknown; text?: unknown; [key: string]: unknown };
            if (candidate.type !== "text" || typeof candidate.text !== "string")
                return part;

            return { ...candidate, text: update(candidate.text) };
        }
    );

    return { ...message, content } as typeof message;
}


function createEvaluationTextStream(value: string) {
    const stream = new ReadableStream(
        {
            start(controller) {
                controller.enqueue({ type: "text-start" as const, id: "evaluation-assistant" });
                controller.enqueue({ type: "text-delta" as const, id: "evaluation-assistant", delta: value });
                controller.enqueue({ type: "text-end" as const, id: "evaluation-assistant" });
                controller.enqueue(
                    {
                        type: "finish" as const,
                        finishReason: { unified: "stop" as const, raw: undefined },
                        usage: {
                            inputTokens: { total: 1, noCache: 1, cacheRead: 0, cacheWrite: 0 },
                            outputTokens: { total: 1, text: 1, reasoning: 0 },
                        },
                    }
                );
                controller.close();
            },
        }
    );

    return {
        stream: stream,
    };
}


async function runOfflineScenario(
    scenario: typeof evaluationScenarios[number],
    overrideSteps?: readonly OfflineModelStep[],
    faultInjection?: EvaluationFaultInjection
): Promise<EvaluationResult> {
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


function findEditorialScenario(id: string): typeof editorialEvaluationScenarios[number] {
    const scenario = editorialEvaluationScenarios.find((candidate) => candidate.id === id);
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


function createRepairLogResult(scenario: typeof evaluationScenarios[number]): EvaluationResult {
    return {
        id: scenario.id,
        category: scenario.category,
        mode: "live-workflow",
        status: "completed",
        text: "",
        artifacts: [],
        routing: {
            calls: [
                { capability: "find_capabilities", input: { query: "read Article" }, status: "completed" },
                { capability: "inspect_article", input: {}, status: "completed" }
            ],
            discoveries: [
                {
                    operationId: "article.inspect",
                    classification: "callable-read",
                    capability: "inspect_article"
                }
            ],
            modelSteps: 0,
            instructionHashes: []
        },
        context: { initialArticleTextIncluded: false, articleReadAttempts: scenario.failure === "transient-read" ? 2 : 1, selectionReads: 0 },
        completion: completedReadState(),
        stageDiagnostics: [],
        failureCategory: null,
        failureOrigin: "none",
        attempts: { assistantModelSteps: 0, generationAttempts: 0, instrumentedModelStages: 0 },
        editorialQuality: "awaiting-author",
        checks: []
    };
}


function completedReadState(): EvaluationResult["completion"] {
    return {
        generationAttempts: 0,
        state: {
            articleRevisionPreserved: true,
            articleStatePreserved: true,
            protectedStatePreserved: true,
            artifacts: 0,
            completedReplies: 1,
            persistedReply: true
        }
    };
}
