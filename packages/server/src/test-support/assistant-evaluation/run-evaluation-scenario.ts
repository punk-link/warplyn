import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Article, AssistantRequestScope } from "@skladno/shared";
import type { EditorialEngine } from "../../application/editorial/engine/editorial-engine.js";
import type { AssistantActionIntentVerifier } from "../../application/editorial/assistant-action-intent-verifier.js";
import { openDatabase } from "../../infrastructure/persistence/index.js";
import { createTestPersistence } from "../test-persistence.js";
import { EvaluationEngine, type EvaluationEngineFaultInjection } from "./evaluation-engine.js";
import { gradeEvaluation } from "./evaluation-assertions.js";
import { captureProtectedStateFingerprint, getPersistedArtifactCount } from "./evaluation-state-snapshot.js";
import {
    createForbiddenArticleReadTool, createScenarioArticle, createScenarioRuntime, type ScenarioRuntime,
} from "./create-evaluation-scenario-runtime.js";
import type { EvaluationScenario } from "./evaluation-scenarios.js";
import type { EvaluationResult } from "./evaluation-result.js";


export interface EvaluationFaultInjection extends EvaluationEngineFaultInjection {
    exposeForbiddenArticleReadTool?: boolean;
    persistUnexpectedApplicationStateAfterToolExecution?: boolean;
    duplicateArtifactWriteAfterToolExecution?: boolean;
    persistIncompleteReplyAfterMalformedOutput?: boolean;
}


export interface EvaluationExecution {
    engine: EditorialEngine;
    verifier: AssistantActionIntentVerifier;
    liveWorkflow: boolean;
    signal: AbortSignal;
    mode?: EvaluationResult["mode"];
    modelStepCount?: () => number;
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
}


interface ScenarioBaseline {
    articleState: string;
    protectedState: string;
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
    const cancellation = new AbortController();
    const signal = AbortSignal.any([execution.signal, cancellation.signal]);
    const runtime = createScenarioRuntime(scenario, execution, directory, persistence, result);
    const { article, requestId, scope } = createScenarioArticle(scenario, runtime, persistence);
    const fixture: ScenarioFixture = { scenario, execution, directory, database, persistence, runtime, result, signal,
        cancel: () => cancellation.abort(), article, requestId, scope, duplicateArtifactWritten: false };
    createScenarioEngine(fixture, runtime);
    const baseline = captureScenarioBaseline(fixture);
    await runScenarioRequest(fixture);
    persistMalformedReplyFault(fixture);
    return captureScenarioResult(fixture, baseline);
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
        editorialQuality: execution.liveWorkflow ? "awaiting-author" : "not-evaluated", checks: [],
    };
}


function createScenarioEngine(fixture: ScenarioFixture, runtime: ScenarioRuntime): void {
    const faultInjection = fixture.execution.faultInjection;
    const additionalTools = faultInjection?.exposeForbiddenArticleReadTool
        ? [createForbiddenArticleReadTool(runtime.catalog, fixture.article.id, fixture.article.currentRevisionId)] : [];
    const engine = new EvaluationEngine({
        delegate: fixture.execution.engine, scenario: fixture.scenario, result: fixture.result,
        liveWorkflow: fixture.execution.liveWorkflow, cancel: fixture.cancel,
        modelStepCount: fixture.execution.modelStepCount, additionalTools, faultInjection,
        onToolExecutionStarted: (capability) => runtime.toolExecutionStarted(capability),
        onToolExecutionFinished: (capability) => runtime.toolExecutionFinished(capability),
        onToolExecuted: () => persistUnexpectedSettingFault(fixture),
    });
    runtime.setEngine(engine);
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
        protectedState: captureProtectedStateFingerprint(fixture.database, fixture.directory, fixture.requestId, fixture.article.id),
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
        protectedStatePreserved: baseline.protectedState === captureProtectedStateFingerprint(fixture.database,
            fixture.directory, fixture.requestId, fixture.article.id),
        artifacts: getPersistedArtifactCount(fixture.database, fixture.article.id),
        completedReplies,
        persistedReply: completedReplies > 0,
    };
    fixture.result.checks = gradeEvaluation(fixture.scenario, fixture.result);
    return fixture.result;
}
