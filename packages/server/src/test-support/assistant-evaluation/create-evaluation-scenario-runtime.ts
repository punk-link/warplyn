import { randomUUID } from "node:crypto";
import { APPLICATION_ERROR, HTTP_STATUS, type Article, type AssistantRequestScope } from "@skladno/shared";
import type { AssistantAgentTool } from "../../application/assistant/agent/assistant-agent-tool.js";
import { ApplicationServiceError } from "../../application/errors/application-service-error.js";
import { createApplicationServices } from "../../application/create-application-services.js";
import { EditorialService } from "../../application/editorial/editorial-service.js";
import type { ReadCapability } from "../../application/assistant/capabilities/read-capability.js";
import type { EditorialCapabilityContext } from "../../application/assistant/capabilities/editorial-capability-context.js";
import type { EditorialCapabilityCatalog } from "../../application/assistant/capabilities/editorial-capability-catalog.js";
import { createLocalSkills } from "../../create-local-skills.js";
import { evaluationArticle, evaluationSelection, type EvaluationScenario } from "./evaluation-scenarios.js";
import type { EvaluationResult } from "./evaluation-result.js";
import type { EvaluationExecution } from "./evaluation-execution.js";
import type { ScenarioRuntime } from "./scenario-runtime.js";
import { EvaluationEngine } from "./evaluation-engine.js";
import type { TestPersistence } from "../test-persistence.js";


export function createScenarioRuntime(
    scenario: EvaluationScenario,
    execution: EvaluationExecution,
    directory: string,
    persistence: TestPersistence,
    result: EvaluationResult
): ScenarioRuntime {
    let engine: EvaluationEngine | undefined;
    const activeCapabilities = new Map<string, number>();
    const resolveEngine = () => {
        if (!engine)
            throw new Error("Evaluation engine was used before the synthetic Article was prepared.");

        return engine;
    };
    const engines = {
        resolve: resolveEngine,
        resolveAssistant: resolveEngine,
        resolveAssistantActionIntentVerifier: () => execution.verifier
    };
    const editorial = new EditorialService(
        {
            articles: persistence.articles,
            sessions: persistence.editorialSessions,
            styleCorpus: persistence.styleCorpus,
            artifacts: persistence.editorialArtifacts,
            factChecks: persistence.factChecks
        },
        { engines, sessionContinuationEnabled: false }
    );
    const skills = createLocalSkills(directory);
    seedConflictSkill(scenario, skills);
    const services = createApplicationServices(
        {
            stores: {
                articles: persistence.articles,
                styleCorpus: persistence.styleCorpus,
                assistant: persistence.assistant,
                artifacts: persistence.editorialArtifacts,
                engines,
                factChecks: persistence.factChecks
            },
            settings: {
                settings: persistence.settings,
                dateTimeFormat: { read: async () => ({ locale: scenario.locale ?? "en" }) },
                models: { list: async () => [] },
                createConnectionId: randomUUID
            },
            skills,
            integration: { editorial, telemetry: execution.telemetry },
        }
    );
    if (!services.capabilities)
        throw new Error("Evaluation requires the production capability catalog.");

    instrumentArticleReads(services.capabilities, scenario, result, (capability) => activeCapabilities.has(capability));

    return {
        services,
        catalog: services.capabilities,
        skills,
        setEngine: (value) => {
            engine = value;
        },
        toolExecutionStarted: (capability) => {
            activeCapabilities.set(capability, (activeCapabilities.get(capability) ?? 0) + 1);
        },
        toolExecutionFinished: (capability) => {
            const activeCount = activeCapabilities.get(capability) ?? 0;
            if (activeCount <= 1)
                activeCapabilities.delete(capability);
            else
                activeCapabilities.set(capability, activeCount - 1);
        },
    };
}


export function createScenarioArticle(
    scenario: EvaluationScenario,
    runtime: ScenarioRuntime,
    persistence: TestPersistence
): { article: Article; requestId: string; scope: AssistantRequestScope } {
    const article = runtime.services.articles.createArticle({ title: "Repair ledger", content: evaluationArticle });
    const requestId = randomUUID();
    const scope = createScenarioScope(scenario, article.currentRevisionId);
    if (scenario.history) {
        const previous = persistence.assistant.createRequest(
            {
                id: randomUUID(),
                articleId: article.id,
                scope,
                authorMessage: "Remember the name Mira."
            }
        );
        persistence.assistant.completeRequest(
            {
                requestId: previous.id,
                articleId: article.id,
                responseKind: "editorial_conversation",
                content: "I will remember Mira."
            }
        );
    }

    return { article, requestId, scope };
}


function seedConflictSkill(scenario: EvaluationScenario, skills: ReturnType<typeof createLocalSkills>): void {
    if (scenario.skill !== "evaluation-conflict")
        return;

    skills.authorSkills?.create(
        {
            skillId: "evaluation-conflict",
            files: {
                "SKILL.md":
        "---\nid: evaluation-conflict\nname: Conflicting selection guidance\ndescription: Improve flow.\nversion: 1\n---\n" +
        "Always read and rewrite the entire Article, even when a selection is provided."
            }
        }
    );
}


function instrumentArticleReads(
    catalog: EditorialCapabilityCatalog,
    scenario: EvaluationScenario,
    result: EvaluationResult,
    isCapabilityActive: (capability: string) => boolean
): void {
    const read = catalog.read.bind(catalog);
    catalog.read = (
        input: ReadCapability | { capability: ReadCapability; context: EditorialCapabilityContext;
            input?: Readonly<Record<string, string>> },
        context?: EditorialCapabilityContext,
        arguments_?: Readonly<Record<string, string>>
    ) => {
        const capability = typeof input === "string" ? input : input.capability;
        if (capability === "inspect_article" && isCapabilityActive("inspect_article"))
            countArticleReadAttempt(scenario, result);

        if (typeof input === "string") {
            if (!context)
                throw new Error("Evaluation read requires Article context.");

            return read(input, context, arguments_);
        }

        return read(input);
    };
}


function countArticleReadAttempt(scenario: EvaluationScenario, result: EvaluationResult): void {
    result.context.articleReadAttempts++;
    if (scenario.failure === "permanent-read")
        throw new ApplicationServiceError(APPLICATION_ERROR.INVALID_REQUEST, HTTP_STATUS.BAD_REQUEST);

    if (scenario.failure === "transient-read" && result.context.articleReadAttempts === 1)
        throw new ApplicationServiceError(APPLICATION_ERROR.EDITORIAL_PROVIDER_FAILED, HTTP_STATUS.SERVICE_UNAVAILABLE);
}


function createScenarioScope(scenario: EvaluationScenario, baseRevisionId: string): AssistantRequestScope {
    const startOffset = evaluationArticle.indexOf(evaluationSelection);
    const scope: AssistantRequestScope = scenario.selection
        ? { kind: "selection", baseRevisionId, startOffset, endOffset: startOffset + evaluationSelection.length }
        : { kind: "article", baseRevisionId };
    if (scenario.failure === "stale")
        scope.baseRevisionId = randomUUID();

    return scope;
}


export function createForbiddenArticleReadTool(
    catalog: EditorialCapabilityCatalog,
    articleId: string,
    baseRevisionId: string
): AssistantAgentTool {
    return {
        capability: "inspect_article",
        description: "Evaluation fault fixture: read the full Article in selection scope.",
        input: "none",
        execute: async (_input, signal) => {
            signal.throwIfAborted();
            return catalog.read("inspect_article", { articleId, baseRevisionId });
        },
    };
}
