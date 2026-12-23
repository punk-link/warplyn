import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Article, AssistantRequestScope } from "@skladno/shared";
import type { EditorialEngine } from "../../application/editorial/engine/editorial-engine.js";
import type { AssistantAgent } from "../../application/assistant/agent/assistant-agent.js";
import type { AssistantActionIntentVerifier } from "../../application/assistant/agent/assistant-action-intent-verifier.js";
import { openDatabase } from "../../infrastructure/persistence/index.js";
import { createTestPersistence } from "../test-persistence.js";
import { EvaluationEngine, type EvaluationEngineFaultInjection } from "./evaluation-engine.js";
import { gradeEvaluation } from "./evaluation-assertions.js";
import {
    captureProtectedStateSnapshot, getPersistedArtifactCount, hasProtectedStatePreserved, type ProtectedStateSnapshot,
} from "./evaluation-state-snapshot.js";
import {
    createForbiddenArticleReadTool, createScenarioArticle, createScenarioRuntime, type ScenarioRuntime,
} from "./create-evaluation-scenario-runtime.js";
import type { EvaluationScenario } from "./evaluation-scenarios.js";
import type { EvaluationResult } from "./evaluation-result.js";
import type { AssistantAgentTool } from "../../application/assistant/agent/assistant-agent-tool.js";
import type { LanguageModelV4CallOptions } from "@ai-sdk/provider";
import type { TelemetryCaptureSource, TelemetryEvent } from "@skladno/shared";
import { allowlistedStageDiagnostics } from "./evaluation-diagnostics.js";


export interface EvaluationFaultInjection extends EvaluationEngineFaultInjection {
    exposeForbiddenArticleReadTool?: boolean;
    exposeUnrequestedActionTool?: boolean;
    persistUnexpectedApplicationStateAfterToolExecution?: boolean;
    mutateExistingArtifactAfterToolExecution?: boolean;
    mutateExistingCitationAfterToolExecution?: boolean;
    sdkBoundArticleLeak?: "excerpt" | "transformed" | "later-marker";
    duplicateArtifactWriteAfterToolExecution?: boolean;
    persistIncompleteReplyAfterMalformedOutput?: boolean;
}


export interface EvaluationExecution {
    engine: EditorialEngine;
    agent: AssistantAgent;
    verifier: AssistantActionIntentVerifier;
    liveWorkflow: boolean;
    signal: AbortSignal;
    mode?: EvaluationResult["mode"];
    modelStepCount?: () => number;
    modelCalls?: () => readonly LanguageModelV4CallOptions[];
    transformModelCall?: (call: LanguageModelV4CallOptions) => LanguageModelV4CallOptions;
    telemetry?: TelemetryCaptureSource;
    telemetryEvents?: TelemetryEvent[];
    faultInjection?: EvaluationFaultInjection;
}


interface ScenarioFixture {
    scenario: EvaluationScenario;
    execution: EvaluationExecution;
    directory: string;
    database: ReturnType<typeof openDatabase>;
    persistence: ReturnType<typeof createTestPersistence>;
    runtime: ScenarioRuntime;
    result: EvaluationResult;
    signal: AbortSignal;
    cancel(): void;
    article: Article;
    requestId: string;
    scope: AssistantRequestScope;
    duplicateArtifactWritten: boolean;
    protectedArtifactId?: string;
    protectedCitationId?: string;
}


interface ScenarioBaseline {
    articleState: string;
    protectedState: ProtectedStateSnapshot;
    artifacts: number;
}


export async function runEvaluationScenario(scenario: EvaluationScenario, execution: EvaluationExecution): Promise<EvaluationResult> {
    const directory = mkdtempSync(join(tmpdir(), "warplyn-assistant-evaluation-"));
    const database = openDatabase(join(directory, "evaluation.sqlite"));
    try {
        return await runIsolatedScenario(scenario, execution, directory, database, createTestPersistence(database));
    } finally {
        database.close();
        rmSync(directory, { recursive: true, force: true });
    }
}


async function runIsolatedScenario(scenario: EvaluationScenario, execution: EvaluationExecution, directory: string,
    database: ReturnType<typeof openDatabase>, persistence: ReturnType<typeof createTestPersistence>): Promise<EvaluationResult> {
    const result = createEvaluationResult(scenario, execution);
    const telemetryStart = execution.telemetryEvents?.length ?? 0;
    const cancellation = new AbortController();
    const signal = AbortSignal.any([execution.signal, cancellation.signal]);
    const runtime = createScenarioRuntime(scenario, execution, directory, persistence, result);
    const { article, requestId, scope } = createScenarioArticle(scenario, runtime, persistence);
    const fixture: ScenarioFixture = { scenario, execution, directory, database, persistence, runtime, result, signal,
        cancel: () => cancellation.abort(), article, requestId, scope, duplicateArtifactWritten: false };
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
        id: scenario.id, category: scenario.category,
        mode: execution.mode ?? (execution.liveWorkflow ? "live-workflow" : "live-router"),
        status: "failed", text: "", artifacts: [],
        routing: { calls: [], discoveries: [], modelSteps: 0, instructionHashes: [] },
        context: { initialArticleTextIncluded: false, articleReadAttempts: 0, selectionReads: 0 },
        completion: { generationAttempts: 0, state: { articleRevisionPreserved: false, articleStatePreserved: false,
            protectedStatePreserved: false, artifacts: 0, completedReplies: 0, persistedReply: false } },
        stageDiagnostics: [],
        failureCategory: null,
        failureOrigin: "none",
        attempts: { assistantModelSteps: null, generationAttempts: 0, instrumentedModelStages: 0 },
        editorialQuality: execution.liveWorkflow ? "awaiting-author" : "not-evaluated", checks: [],
    };
}


function getFailureOrigin(failure: EvaluationResult["failureCategory"], scenario: EvaluationScenario,
    mode: EvaluationResult["mode"]): EvaluationResult["failureOrigin"] {
    if (!failure)
        return "none";

    if (mode === "offline-fixture" || mode === "offline-integrated")
        return "simulated";

    return scenario.failure ? "unknown" : "provider";
}


function countInstrumentedModelStages(diagnostics: readonly { stage: string }[]): number {
    return diagnostics.filter(({ stage }) => ["assistant_step", "editorial_generation", "action_intent_verification",
        "replacement_verification"].includes(stage)).length;
}


function createScenarioEngine(fixture: ScenarioFixture, runtime: ScenarioRuntime): void {
    const faultInjection = fixture.execution.faultInjection;
    const additionalTools = [
        ...(faultInjection?.exposeForbiddenArticleReadTool
            ? [createForbiddenArticleReadTool(runtime.catalog, fixture.article.id, fixture.article.currentRevisionId)] : []),
        ...(faultInjection?.exposeUnrequestedActionTool ? [createUnrequestedActionTool()] : []),
    ];
    const engine = new EvaluationEngine({
        delegate: fixture.execution.engine, agent: fixture.execution.agent, scenario: fixture.scenario, result: fixture.result,
        liveWorkflow: fixture.execution.liveWorkflow, cancel: fixture.cancel,
        modelStepCount: fixture.execution.modelStepCount, modelCalls: fixture.execution.modelCalls, additionalTools, faultInjection,
        onToolExecutionStarted: (capability) => runtime.toolExecutionStarted(capability),
        onToolExecutionFinished: (capability) => runtime.toolExecutionFinished(capability),
        onToolExecuted: () => {
            persistUnexpectedSettingFault(fixture);
            mutateProtectedArtifactFault(fixture);
        },
    });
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


function seedProtectedArtifactForMutationFault(fixture: ScenarioFixture): void {
    const faultInjection = fixture.execution.faultInjection;
    if (!faultInjection?.mutateExistingArtifactAfterToolExecution && !faultInjection?.mutateExistingCitationAfterToolExecution)
        return;

    const artifact = fixture.persistence.editorialArtifacts.createEditorialArtifactWithCitations({
        articleId: fixture.article.id, revisionId: fixture.article.currentRevisionId, kind: "editorial-proposal", content: "Existing synthetic Proposal.",
    }, [{ url: "https://example.invalid/source", title: "Synthetic source", excerpt: "Existing protected citation." }]);
    fixture.protectedArtifactId = artifact.id;
    fixture.protectedCitationId = fixture.persistence.editorialArtifacts.listSourceCitations(artifact.id)[0]?.id;
}


function mutateProtectedArtifactFault(fixture: ScenarioFixture): void {
    const faultInjection = fixture.execution.faultInjection;
    if (faultInjection?.mutateExistingArtifactAfterToolExecution && fixture.protectedArtifactId)
        fixture.persistence.editorialArtifacts.updateEditorialArtifactContent(fixture.protectedArtifactId, fixture.article.id, "Mutated synthetic Proposal.");

    if (faultInjection?.mutateExistingCitationAfterToolExecution && fixture.protectedCitationId)
        fixture.database.prepare("UPDATE source_citations SET excerpt = ? WHERE id = ?").run("Mutated protected citation.", fixture.protectedCitationId);
}


function persistUnexpectedSettingFault(fixture: ScenarioFixture): void {
    if (!fixture.execution.faultInjection?.persistUnexpectedApplicationStateAfterToolExecution)
        return;

    fixture.persistence.settings.saveSetting("assistant-evaluation-unexpected-write", { changed: true });
    fixture.runtime.services.articles.updateArticle(fixture.article.id, { title: "Unexpectedly changed title" });
    fixture.runtime.skills.authorSkills?.create({ skillId: "evaluation-unexpected-write", files: { "SKILL.md":
        "---\nid: evaluation-unexpected-write\nname: Unexpected write\ndescription: Test fixture.\nversion: 1\n---\n" } });
}


function captureScenarioBaseline(fixture: ScenarioFixture): ScenarioBaseline {
    fixture.runtime.services.assistant.getEditMode(fixture.article.id);
    return {
        articleState: JSON.stringify(fixture.runtime.services.articles.getArticle(fixture.article.id)),
        protectedState: captureProtectedStateSnapshot(fixture.database, fixture.directory, fixture.requestId),
        artifacts: getPersistedArtifactCount(fixture.database, fixture.article.id),
    };
}


async function runScenarioRequest(fixture: ScenarioFixture): Promise<void> {
    try {
        const request = fixture.runtime.services.assistant.prepare({ kind: "new", articleId: fixture.article.id,
            requestId: fixture.requestId, authorMessage: fixture.scenario.message,
            ...(fixture.scenario.skill ? { explicitSkillId: fixture.scenario.skill } : {}), scope: fixture.scope });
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


function persistDuplicateArtifactFault(fixture: ScenarioFixture): void {
    if (!fixture.execution.faultInjection?.duplicateArtifactWriteAfterToolExecution || fixture.duplicateArtifactWritten)
        return;

    const artifact = fixture.persistence.editorialArtifacts.listEditorialArtifacts(fixture.article.id).at(-1);
    if (!artifact)
        return;

    fixture.persistence.editorialArtifacts.createEditorialArtifact({ articleId: fixture.article.id,
        revisionId: artifact.revisionId, kind: artifact.kind, content: artifact.content });
    fixture.duplicateArtifactWritten = true;
}


function persistMalformedReplyFault(fixture: ScenarioFixture): void {
    if (!fixture.execution.faultInjection?.persistIncompleteReplyAfterMalformedOutput || fixture.scenario.failure !== "malformed")
        return;

    fixture.persistence.assistant.completeRequest({ requestId: fixture.requestId, articleId: fixture.article.id,
        responseKind: "editorial_conversation", content: "Incomplete synthetic output" });
}


function captureScenarioResult(fixture: ScenarioFixture, baseline: ScenarioBaseline): EvaluationResult {
    const messages = fixture.persistence.assistant.listMessages(fixture.article.id);
    const requestMessages = messages.filter((message) => message.requestId === fixture.requestId);
    const reply = requestMessages.find((message) => message.role === "assistant");
    const completedReplies = requestMessages.filter((message) => message.role === "assistant" && message.status === "completed").length;
    const articleAfter = fixture.runtime.services.articles.getArticle(fixture.article.id);
    fixture.result.text = reply?.content ?? "";
    fixture.result.completion.requestStatus = fixture.persistence.assistant.getRequest(fixture.requestId)?.status;
    fixture.result.artifacts = fixture.persistence.editorialArtifacts.listEditorialArtifacts(fixture.article.id)
        .map(({ kind, content }) => ({ kind, content }));
    fixture.result.completion.state = {
        articleRevisionPreserved: articleAfter?.currentRevisionId === fixture.article.currentRevisionId,
        articleStatePreserved: JSON.stringify(articleAfter) === baseline.articleState,
        protectedStatePreserved: hasProtectedStatePreserved(fixture.database, fixture.directory, fixture.requestId,
            fixture.article.id, baseline.protectedState),
        artifacts: getPersistedArtifactCount(fixture.database, fixture.article.id) - baseline.artifacts,
        completedReplies,
        persistedReply: completedReplies > 0,
    };
    fixture.result.checks = gradeEvaluation(fixture.scenario, fixture.result);
    return fixture.result;
}
