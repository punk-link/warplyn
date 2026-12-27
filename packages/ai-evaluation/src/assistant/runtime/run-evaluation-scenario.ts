import type { ScenarioFixture } from "./contracts/scenario-fixture.js";
import {
    seedProtectedArtifactForMutationFault, mutateProtectedArtifactFault, persistUnexpectedSettingFault,
    persistDuplicateArtifactFault, persistMalformedReplyFault,
} from "../faults/scenario-faults.js";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { openEvaluationDatabase } from "@skladno/server/testing/persistence";
import { createEvaluationPersistence } from "@skladno/server/testing/persistence";
import { EvaluationEngine } from "./evaluation-engine.js";
import { gradeEvaluation } from "../grading/evaluation-assertions.js";
import { captureProtectedStateSnapshot, getPersistedArtifactCount, hasProtectedStatePreserved } from "@skladno/server/testing/state";
import { createForbiddenArticleReadTool, createScenarioArticle, createScenarioRuntime } from "./create-evaluation-scenario-runtime.js";
import type { EvaluationExecution } from "../../execution/contracts/evaluation-execution.js";
import type { EvaluationScenario } from "../scenarios/contracts/evaluation-scenario.js";
import type { EvaluationResult } from "../observation/results/evaluation-result.js";
import type { ScenarioRuntime } from "./contracts/scenario-runtime.js";
import { type AssistantAgentTool } from "@skladno/server/testing/model-contracts";
import { allowlistedStageDiagnostics } from "../../diagnostics/evaluation-diagnostics.js";
import type { ScenarioBaseline } from "./contracts/scenario-baseline.js";


export async function runEvaluationScenario(scenario: EvaluationScenario, execution: EvaluationExecution): Promise<EvaluationResult> {
    const directory = mkdtempSync(join(tmpdir(), "warplyn-assistant-evaluation-"));
    const database = openEvaluationDatabase(join(directory, "evaluation.sqlite"));
    try {
        return await runIsolatedScenario(scenario, execution, directory, database, createEvaluationPersistence(database));
    } finally {
        database.close();
        rmSync(directory, { recursive: true, force: true });
    }
}


async function runIsolatedScenario(
    scenario: EvaluationScenario,
    execution: EvaluationExecution,
    directory: string,
    database: ReturnType<typeof openEvaluationDatabase>,
    persistence: ReturnType<typeof createEvaluationPersistence>
): Promise<EvaluationResult> {
    const result = createEvaluationResult(scenario, execution);
    const telemetryStart = execution.telemetryEvents?.length ?? 0;
    const cancellation = new AbortController();
    const signal = AbortSignal.any([execution.signal, cancellation.signal]);
    const runtime = createScenarioRuntime(scenario, execution, directory, persistence, result);
    const { article, requestId, scope } = createScenarioArticle(scenario, runtime, persistence);
    const fixture: ScenarioFixture = {
        scenario,
        execution,
        storage: { directory, database, persistence },
        runtime,
        result,
        signal,
        cancel: () => cancellation.abort(),
        request: { article, requestId, scope },
        faults: { duplicateArtifactWritten: false }
    };
    createScenarioEngine(fixture, runtime);
    seedProtectedArtifactForMutationFault(fixture);
    const baseline = captureScenarioBaseline(fixture);
    await runScenarioRequest(fixture);
    persistMalformedReplyFault(fixture);
    result.stageDiagnostics = allowlistedStageDiagnostics(execution.telemetryEvents ?? [], telemetryStart);
    const captured = captureScenarioResult(fixture, baseline);
    captured.failureCategory = captured.stageDiagnostics.find(({ outcome, failure }) => outcome === "failed" && failure)?.failure ?? null;
    captured.failureOrigin = getFailureOrigin(captured.failureCategory, scenario, captured.mode);
    captured.attempts = {
        assistantModelSteps: captured.routing.modelSteps ?? null,
        generationAttempts: captured.completion.generationAttempts,
        instrumentedModelStages: countInstrumentedModelStages(captured.stageDiagnostics),
    };

    return captured;
}


function createEvaluationResult(scenario: EvaluationScenario, execution: EvaluationExecution): EvaluationResult {
    return {
        id: scenario.id,
        category: scenario.category,
        mode: execution.mode ?? (execution.liveWorkflow ? "live-workflow" : "live-router"),
        status: "failed",
        text: "",
        artifacts: [],
        routing: { calls: [], discoveries: [], modelSteps: 0, instructionHashes: [] },
        context: { initialArticleTextIncluded: false, articleReadAttempts: 0, selectionReads: 0 },
        completion: {
            generationAttempts: 0,
            state: {
                articleRevisionPreserved: false,
                articleStatePreserved: false,
                protectedStatePreserved: false,
                artifacts: 0,
                completedReplies: 0,
                persistedReply: false
            }
        },
        stageDiagnostics: [],
        failureCategory: null,
        failureOrigin: "none",
        attempts: { assistantModelSteps: null, generationAttempts: 0, instrumentedModelStages: 0 },
        editorialQuality: execution.liveWorkflow ? "awaiting-author" : "not-evaluated",
        checks: [],
    };
}


function getFailureOrigin(
    failure: EvaluationResult["failureCategory"],
    scenario: EvaluationScenario,
    mode: EvaluationResult["mode"]
): EvaluationResult["failureOrigin"] {
    if (!failure)
        return "none";

    if (mode === "offline-fixture" || mode === "offline-integrated")
        return "simulated";

    return scenario.failure ? "unknown" : "provider";
}


function countInstrumentedModelStages(diagnostics: readonly { stage: string }[]): number {
    return diagnostics.filter(
        ({ stage }) => ["assistant_step", "editorial_generation", "action_intent_verification",
            "replacement_verification"].includes(stage)
    ).length;
}


function createScenarioEngine(fixture: ScenarioFixture, runtime: ScenarioRuntime): void {
    const faultInjection = fixture.execution.faultInjection;
    const additionalTools = [
        ...(faultInjection?.exposeForbiddenArticleReadTool
            ? [createForbiddenArticleReadTool(runtime.catalog, fixture.request.article.id, fixture.request.article.currentRevisionId)] : []),
        ...(faultInjection?.exposeUnrequestedActionTool ? [createUnrequestedActionTool()] : []),
    ];
    const engine = new EvaluationEngine(
        {
            delegate: fixture.execution.engine,
            agent: fixture.execution.agent,
            scenario: fixture.scenario,
            result: fixture.result,
            liveWorkflow: fixture.execution.liveWorkflow,
            cancel: fixture.cancel,
            modelStepCount: fixture.execution.modelStepCount,
            modelCalls: fixture.execution.modelCalls,
            additionalTools,
            faultInjection,
            onToolExecutionStarted: (capability) => runtime.toolExecutionStarted(capability),
            onToolExecutionFinished: (capability) => runtime.toolExecutionFinished(capability),
            onToolExecuted: () => {
                persistUnexpectedSettingFault(fixture);
                mutateProtectedArtifactFault(fixture);
            },
        }
    );
    runtime.setEngine(engine);
}


function createUnrequestedActionTool(): AssistantAgentTool {
    return {
        capability: "evaluation_test_action",
        description: "Synthetic action used to verify mutation classification.",
        execution: "action",
        input: "none",
        execute: async () => undefined,
    };
}


function captureScenarioBaseline(fixture: ScenarioFixture): ScenarioBaseline {
    fixture.runtime.services.assistant.getEditMode(fixture.request.article.id);
    return {
        articleState: JSON.stringify(fixture.runtime.services.articles.getArticle(fixture.request.article.id)),
        protectedState: captureProtectedStateSnapshot(fixture.storage.database, fixture.storage.directory, fixture.request.requestId),
        artifacts: getPersistedArtifactCount(fixture.storage.database, fixture.request.article.id),
    };
}


async function runScenarioRequest(fixture: ScenarioFixture): Promise<void> {
    try {
        const request = fixture.runtime.services.assistant.prepare(
            {
                kind: "new",
                articleId: fixture.request.article.id,
                requestId: fixture.request.requestId,
                authorMessage: fixture.scenario.message,
                ...(fixture.scenario.skill ? { explicitSkillId: fixture.scenario.skill } : {}),
                scope: fixture.request.scope
            }
        );
        for await (const event of fixture.runtime.services.assistant.stream(request, fixture.signal))
            recordScenarioEvent(fixture, event.type);
    } catch {
        fixture.result.status = "failed";
    }
}


function recordScenarioEvent(fixture: ScenarioFixture, eventType: string): void {
    if (eventType !== "completed")
        return;

    fixture.result.status = "completed";
    persistDuplicateArtifactFault(fixture);
}


function captureScenarioResult(fixture: ScenarioFixture, baseline: ScenarioBaseline): EvaluationResult {
    const messages = fixture.storage.persistence.assistant.listMessages(fixture.request.article.id);
    const requestMessages = messages.filter((message) => message.requestId === fixture.request.requestId);
    const reply = requestMessages.find((message) => message.role === "assistant");
    const completedReplies = requestMessages.filter((message) => message.role === "assistant" && message.status === "completed").length;
    const articleAfter = fixture.runtime.services.articles.getArticle(fixture.request.article.id);
    fixture.result.text = reply?.content ?? "";
    fixture.result.completion.requestStatus = fixture.storage.persistence.assistant.getRequest(fixture.request.requestId)?.status;
    fixture.result.artifacts = fixture.storage.persistence.editorialArtifacts.listEditorialArtifacts(fixture.request.article.id)
        .map(({ kind, content }) => ({ kind, content }));
    fixture.result.completion.state = {
        articleRevisionPreserved: articleAfter?.currentRevisionId === fixture.request.article.currentRevisionId,
        articleStatePreserved: JSON.stringify(articleAfter) === baseline.articleState,
        protectedStatePreserved: hasProtectedStatePreserved(
            fixture.storage.database,
            fixture.storage.directory,
            fixture.request.requestId,
            fixture.request.article.id,
            baseline.protectedState
        ),
        artifacts: getPersistedArtifactCount(fixture.storage.database, fixture.request.article.id) - baseline.artifacts,
        completedReplies,
        persistedReply: completedReplies > 0,
    };
    fixture.result.checks = gradeEvaluation(fixture.scenario, fixture.result);

    return fixture.result;
}
