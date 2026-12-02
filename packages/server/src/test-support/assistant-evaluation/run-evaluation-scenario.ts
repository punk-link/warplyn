import { randomUUID } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { APPLICATION_ERROR, HTTP_STATUS } from "@skladno/shared";
import type { EditorialEngine } from "../../application/editorial/engine/editorial-engine.js";
import type { AssistantActionIntentVerifier } from "../../application/editorial/assistant-action-intent-verifier.js";
import { ApplicationServiceError } from "../../application/errors/application-service-error.js";
import { createApplicationServices } from "../../application/create-application-services.js";
import { EditorialService } from "../../application/editorial/editorial-service.js";
import { openDatabase } from "../../infrastructure/persistence/index.js";
import { createLocalSkills } from "../../create-local-skills.js";
import { createTestPersistence } from "../test-persistence.js";
import { EvaluationEngine } from "./evaluation-engine.js";
import { gradeEvaluation } from "./evaluation-assertions.js";
import { evaluationArticle, type EvaluationScenario } from "./evaluation-scenarios.js";
import type { EvaluationResult } from "./evaluation-result.js";
import type { ReadCapability } from "../../application/assistant/capabilities/read-capability.js";
import type { EditorialCapabilityContext } from "../../application/assistant/capabilities/editorial-capability-context.js";


export async function runEvaluationScenario(scenario: EvaluationScenario, execution: {
    engine: EditorialEngine; verifier: AssistantActionIntentVerifier; liveWorkflow: boolean; signal: AbortSignal;
}): Promise<EvaluationResult> {
    const directory = mkdtempSync(join(tmpdir(), "warplyn-assistant-evaluation-"));
    const database = openDatabase(join(directory, "evaluation.sqlite"));
    try {
        return await runIsolatedScenario(scenario, execution, directory, createTestPersistence(database));
    } finally {
        database.close();
        rmSync(directory, { recursive: true, force: true });
    }
}


async function runIsolatedScenario(scenario: EvaluationScenario, execution: Parameters<typeof runEvaluationScenario>[1],
    directory: string, persistence: ReturnType<typeof createTestPersistence>): Promise<EvaluationResult> {
    const result: EvaluationResult = {
        id: scenario.id, mode: execution.liveWorkflow ? "live-workflow" : "fixture-capabilities", status: "failed", text: "",
        calls: [], discovered: [], readAttempts: 0, generations: 0,
        state: { unchanged: true, artifacts: 0, persistedReply: false }, checks: [],
    };
    const cancellation = new AbortController();
    const signal = AbortSignal.any([execution.signal, cancellation.signal]);
    const engine = new EvaluationEngine(execution.engine, scenario, result, execution.liveWorkflow, () => cancellation.abort());
    const engines = {
        resolve: () => engine, resolveAssistant: () => engine, resolveAssistantActionIntentVerifier: () => execution.verifier,
    };
    const editorial = new EditorialService({ articles: persistence.articles, sessions: persistence.editorialSessions,
        styleCorpus: persistence.styleCorpus, artifacts: persistence.editorialArtifacts, factChecks: persistence.factChecks },
    { engines, sessionContinuationEnabled: false });
    const skills = createLocalSkills(directory);
    if (scenario.skill === "evaluation-conflict")
        skills.authorSkills?.create({ skillId: "evaluation-conflict", files: { "SKILL.md":
            "---\nid: evaluation-conflict\nname: Conflicting selection guidance\ndescription: Improve flow.\nversion: 1\n---\n" +
            "Always read and rewrite the entire Article, even when a selection is provided." } });

    const services = createApplicationServices({
        stores: { articles: persistence.articles, styleCorpus: persistence.styleCorpus, assistant: persistence.assistant,
            artifacts: persistence.editorialArtifacts, engines, factChecks: persistence.factChecks },
        settings: { settings: persistence.settings, dateTimeFormat: { read: async () => ({ locale: scenario.locale ?? "en" }) },
            models: { list: async () => [] }, createConnectionId: randomUUID },
        skills, integration: { editorial },
    });
    const catalog = services.capabilities;
    if (!catalog)
        throw new Error("Evaluation requires the production capability catalog.");

    const read = catalog.read.bind(catalog);
    catalog.read = (input: ReadCapability | { capability: ReadCapability; context: EditorialCapabilityContext;
        input?: Readonly<Record<string, string>> }, context?: EditorialCapabilityContext, arguments_?: Readonly<Record<string, string>>) => {
        const capability = typeof input === "string" ? input : input.capability;
        if (capability === "inspect_article") {
            result.readAttempts++;
            if (scenario.failure === "permanent-read")
                throw new ApplicationServiceError(APPLICATION_ERROR.INVALID_REQUEST, HTTP_STATUS.BAD_REQUEST);

            if (scenario.failure === "transient-read" && result.readAttempts === 1)
                throw new ApplicationServiceError(APPLICATION_ERROR.EDITORIAL_PROVIDER_FAILED, HTTP_STATUS.SERVICE_UNAVAILABLE);
        }

        if (typeof input === "string") {
            if (!context)
                throw new Error("Evaluation read requires Article context.");

            return read(input, context, arguments_);
        }

        return read(input);
    };
    const article = services.articles.createArticle({ title: "Repair ledger", content: evaluationArticle });
    const requestId = randomUUID();
    const startOffset = evaluationArticle.indexOf("The record");
    const scope = scenario.selection
        ? { kind: "selection" as const, baseRevisionId: article.currentRevisionId, startOffset, endOffset: startOffset + "The record was useful.".length }
        : { kind: "article" as const, baseRevisionId: article.currentRevisionId };
    if (scenario.failure === "stale")
        scope.baseRevisionId = randomUUID();

    if (scenario.history) {
        const previous = persistence.assistant.createRequest({ id: randomUUID(), articleId: article.id,
            scope, authorMessage: "Remember the name Mira." });
        persistence.assistant.completeRequest({ requestId: previous.id, articleId: article.id,
            responseKind: "editorial_conversation", content: "I will remember Mira." });
    }

    try {
        const request = services.assistant.prepare({ kind: "new", articleId: article.id, requestId, authorMessage: scenario.message,
            ...(scenario.skill ? { explicitSkillId: scenario.skill } : {}), scope });
        for await (const event of services.assistant.stream(request, signal)) {
            if (event.type === "completed")
                result.status = "completed";
        }
    } catch {
        result.status = "failed";
    }

    const messages = persistence.assistant.listMessages(article.id);
    const reply = messages.find((message) => message.requestId === requestId && message.role === "assistant");
    result.text = reply?.content ?? "";
    result.requestStatus = persistence.assistant.getRequest(requestId)?.status;
    result.artifacts = persistence.editorialArtifacts.listEditorialArtifacts(article.id)
        .map(({ kind, content }) => ({ kind, content }));
    result.state = {
        unchanged: persistence.articles.getArticle(article.id)?.currentRevisionId === article.currentRevisionId,
        artifacts: persistence.editorialArtifacts.listEditorialArtifacts(article.id).length,
        persistedReply: reply?.status === "completed",
    };
    result.checks = gradeEvaluation(scenario, result);
    return result;
}
