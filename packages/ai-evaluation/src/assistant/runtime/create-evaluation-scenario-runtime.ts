import { createEvaluationApplication, type EvaluationApplication } from "@skladno/server/testing/application";
import { randomUUID } from "node:crypto";
import { APPLICATION_ERROR, HTTP_STATUS, type Article, type AssistantRequestScope } from "@skladno/shared";
import { type AssistantAgentTool } from "@skladno/server/testing/model-contracts";
import { createEvaluationApplicationError } from "@skladno/server/testing/application";
import { type ReadCapability } from "@skladno/server/testing/application";
import { type EditorialCapabilityContext } from "@skladno/server/testing/application";
import { evaluationArticle, evaluationSelection } from "../scenarios/evaluation-scenario-context.js";
import { type EvaluationScenario } from "../scenarios/contracts/evaluation-scenario.js";
import type { EvaluationResult } from "../observation/results/evaluation-result.js";
import type { EvaluationExecution } from "../../execution/contracts/evaluation-execution.js";
import type { ScenarioRuntime } from "./contracts/scenario-runtime.js";
import { EvaluationEngine } from "./evaluation-engine.js";
import { type EvaluationPersistence } from "@skladno/server/testing/persistence";


export function createScenarioRuntime(
    scenario: EvaluationScenario,
    execution: EvaluationExecution,
    directory: string,
    persistence: EvaluationPersistence,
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
    const application = createEvaluationApplication(
        directory,
        persistence,
        engines,
        {
            locale: scenario.locale ?? "en",
            telemetry: execution.telemetry,
            configureSkills: (skills) => seedConflictSkill(scenario, skills),
        }
    );

    instrumentArticleReads(application.catalog, scenario, result, (capability) => activeCapabilities.has(capability));

    return {
        ...application,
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
    persistence: EvaluationPersistence
): { article: Article; requestId: string; scope: AssistantRequestScope } {
    const article = runtime.services.articles.createArticle({ title: "Repair ledger", content: scenario.material?.article ?? evaluationArticle });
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


function seedConflictSkill(scenario: EvaluationScenario, skills: EvaluationApplication["skills"]): void {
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
    catalog: EvaluationApplication["catalog"],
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
        throw createEvaluationApplicationError(APPLICATION_ERROR.INVALID_REQUEST, HTTP_STATUS.BAD_REQUEST);

    if (scenario.failure === "transient-read" && result.context.articleReadAttempts === 1)
        throw createEvaluationApplicationError(APPLICATION_ERROR.EDITORIAL_PROVIDER_FAILED, HTTP_STATUS.SERVICE_UNAVAILABLE);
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
    catalog: EvaluationApplication["catalog"],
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
