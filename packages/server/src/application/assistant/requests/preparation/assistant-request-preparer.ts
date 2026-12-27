import { success, failure } from "@skladno/shared";
import { APPLICATION_ERROR, type AssistantMessage, type EditorialOperation } from "@skladno/shared";

import type { ArticleStore } from "../../../articles/ports/article-store.js";
import type { AssistantStore } from "../../ports/assistant-store.js";
import type { AssistantAgentResolver } from "../../agent/ports/assistant-agent-resolver.js";
import { editorialCapabilityDefinitions } from "../../capabilities/definitions/editorial-capability-registry.js";
import { createAssistantStreamContext } from "../../capabilities/execution/assistant-stream-context.js";
import type { StyleCorpusStore } from "../../../capabilities/ports/style-corpus-store.js";
import { getCapabilityForEditorialOperation, type EditorialCapabilityCatalog } from "../../capabilities/catalog/editorial-capability-catalog.js";
import type { PreparedAssistantRequest } from "./prepared-assistant-request.js";
import type { ReplayedAssistantRequest } from "../replayed-assistant-request.js";
import type { AssistantServiceRequest } from "../assistant-service-request.js";
import type { SkillCatalog as AssistantSkillCatalog } from "../../../skills/contracts/index.js";
import type { AssistantSkillPackage } from "../../../skills/contracts/index.js";
import { prepareSkillExecution } from "../../../skills/contracts/index.js";
import { captureAssistantArticleContext } from "./capture-assistant-article-context.js";
import { preparationStep } from "./assistant-preparation-step.js";
import { checkSelectionOffsets } from "../../../capabilities/contracts/selection-context.js";
import type { AssistantPreparationResult } from "./results/assistant-preparation-result.js";
import { failure as applicationFailure, type ApplicationResult } from "../../../errors/application-result.js";
import { unwrapApplicationResult } from "../../../errors/unwrap-application-result.js";


export class AssistantRequestPreparer {
    constructor(
        private readonly dependencies: {
            articles: Pick<ArticleStore, "getArticle">;
            assistant: AssistantStore;
            styleCorpus: StyleCorpusStore;
            engines: AssistantAgentResolver;
            capabilities?: EditorialCapabilityCatalog;
            skills: AssistantSkillCatalog;
        }
    ) { }


    listMessages(articleId: string): AssistantMessage[] {
        return unwrapApplicationResult(this.readArticleMessages(articleId, () => this.dependencies.assistant.listMessages(articleId)));
    }


    listMessageHistory(articleId: string): import("@skladno/shared").AssistantMessageHistory {
        return unwrapApplicationResult(this.readArticleMessages(articleId, () => this.dependencies.assistant.listMessageHistory(articleId)));
    }


    private readArticleMessages<T>(articleId: string, read: () => T): ApplicationResult<T> {
        if (!this.dependencies.articles.getArticle(articleId))
            return applicationFailure(APPLICATION_ERROR.ARTICLE_NOT_FOUND, "not-found");

        return success(read());
    }


    prepare(request: AssistantServiceRequest): AssistantPreparationResult {
        const article = this.dependencies.articles.getArticle(request.articleId);
        if (!article)
            return failure({ code: APPLICATION_ERROR.ARTICLE_NOT_FOUND });

        const replay = this.getReplayInput(request);
        if (!replay.ok)
            return replay;

        const validation = this.validatePreparation(replay.value, article.currentRevisionId, article.currentRevision.content);
        if (!validation.ok)
            return validation;

        const routing = this.resolveRequestRouting(replay.value);
        if (!routing.ok)
            return routing;

        const resolvedValidation = this.validateResolvedRequest(replay.value, routing.value.operation, routing.value.usesCapabilityLoop);
        if (!resolvedValidation.ok)
            return resolvedValidation;

        const context = captureAssistantArticleContext(this.dependencies.styleCorpus, article, routing.value.operation, replay.value.targetLanguage);
        if (!context.ok)
            return context;

        return success(this.assembleRequest(replay.value, context.value, routing.value));
    }


    private assembleRequest(
        request: ReplayedAssistantRequest,
        article: PreparedAssistantRequest["article"],
        routing: Extract<ReturnType<AssistantRequestPreparer["resolveRequestRouting"]>, { ok: true }>["value"],
    ): PreparedAssistantRequest {
        const { agent, usesCapabilityLoop, operation, ...skillRouting } = routing;

        return (
            {
                ...request,
                article,
                ...skillRouting,
                execution: {
                    agent,
                    streamGeneration: (prepared, signal) => this.streamGeneration(prepared, signal),
                    usesCapabilityLoop,
                    operation,
                    capabilityActivities: [],
                    pendingActions: [],
                    authorizedActions: [],

                    ...(!usesCapabilityLoop && operation ? { completedCapability: getCapabilityForEditorialOperation(operation) } : {})
                },
            }
        );
    }


    private streamGeneration(request: PreparedAssistantRequest, signal: AbortSignal) {
        const capability = request.execution.operation && getCapabilityForEditorialOperation(request.execution.operation);
        const definition = editorialCapabilityDefinitions.find((candidate) => candidate.id === capability);
        if (!definition || !this.dependencies.capabilities)
            throw new Error("Assistant generation capability is unavailable.");

        const excerpt = request.scope.kind === "selection"
            ? request.article.content.slice(request.scope.startOffset, request.scope.endOffset)
            : request.article.content;
        const input = {
            ...(request.execution.operation ? { operation: request.execution.operation } : {}),
            ...(request.targetLanguage ? { targetLanguage: request.targetLanguage } : {}),
        };
        const context = createAssistantStreamContext(request, excerpt, request.authorMessage, definition, input);

        return this.dependencies.capabilities.stream(context, signal, true);
    }


    private getReplayInput(request: AssistantServiceRequest): AssistantPreparationResult<ReplayedAssistantRequest> {
        if (request.kind === "new")
            return success(request);

        const original = this.dependencies.assistant.getRequest(request.retryOfRequestId);
        if (!original || original.articleId !== request.articleId || (original.status !== "failed" && original.status !== "cancelled"))
            return failure({ code: APPLICATION_ERROR.ASSISTANT_RETRY_INVALID });

        return success(
            {
                kind: "new",
                requestId: request.requestId,
                authorMessage: original.authorMessage,
                scope: original.scope,
                ...(request.interfaceLocale ? { interfaceLocale: request.interfaceLocale } : {}),
                ...(original.explicitSkillId ? { explicitSkillId: original.explicitSkillId } : {}),
                ...(original.skillOffset === undefined ? {} : { skillOffset: original.skillOffset }),
                ...(original.targetLanguage ? { targetLanguage: original.targetLanguage } : {}),
                retryOfRequestId: original.id,
                articleId: request.articleId,
            }
        );
    }


    private validatePreparation(request: ReplayedAssistantRequest, currentRevisionId: string, articleContent: string): AssistantPreparationResult<void> {
        if (currentRevisionId !== request.scope.baseRevisionId)
            return failure({ code: APPLICATION_ERROR.REVISION_CONFLICT });

        if (request.explicitSkillId && !this.dependencies.skills.discover().some((skill) => skill.reference.id === request.explicitSkillId))
            return failure({ code: APPLICATION_ERROR.ASSISTANT_SKILL_UNSUPPORTED });

        const scope = request.scope;
        if (scope.kind === "selection")
            return preparationStep(
                checkSelectionOffsets(articleContent, scope.startOffset, scope.endOffset),
                APPLICATION_ERROR.ASSISTANT_SELECTION_INVALID
            );

        return success(undefined);
    }


    private resolveRequestRouting(request: ReplayedAssistantRequest): AssistantPreparationResult<{
        resolvedSkillId?: string; resolvedSkill?: AssistantSkillPackage; loadedSkills?: AssistantSkillPackage[];
        operation?: EditorialOperation;
        agent: PreparedAssistantRequest["execution"]["agent"]; usesCapabilityLoop: boolean;
    }> {
        return request.explicitSkillId
            ? this.resolveExplicitSkillRouting(request, request.explicitSkillId)
            : this.resolveDefaultRouting();
    }


    private resolveDefaultRouting(): AssistantPreparationResult<{
        agent: PreparedAssistantRequest["execution"]["agent"]; usesCapabilityLoop: boolean;
    }> {
        const agent = this.dependencies.engines.resolveAssistant?.();
        if (!agent)
            return failure({ code: APPLICATION_ERROR.EDITORIAL_CONFIGURATION_MISSING });

        return success({ agent, usesCapabilityLoop: Boolean(agent.streamAssistant && this.dependencies.capabilities) });
    }


    private resolveExplicitSkillRouting(
        request: ReplayedAssistantRequest,
        resolvedSkillId: string,
    ): AssistantPreparationResult<{
        resolvedSkillId?: string; resolvedSkill?: AssistantSkillPackage; loadedSkills?: AssistantSkillPackage[];
        operation?: EditorialOperation;
        agent: PreparedAssistantRequest["execution"]["agent"]; usesCapabilityLoop: boolean;
    }> {
        const summary = this.dependencies.skills.discover().find((skill) => skill.reference.id === resolvedSkillId);
        const resolvedSkill = summary && this.dependencies.skills.load([summary.reference])[0];
        if (!resolvedSkill)
            return failure({ code: APPLICATION_ERROR.ASSISTANT_SKILL_UNSUPPORTED });

        const resolved = preparationStep(
            prepareSkillExecution(resolvedSkill, request.scope.kind),
            APPLICATION_ERROR.ASSISTANT_SKILL_SCOPE_INCOMPATIBLE
        );
        if (!resolved.ok)
            return resolved;

        const generationConfigured = !resolved.value.operation ||
            this.dependencies.engines.isGenerationConfigured(resolved.value.operation, resolvedSkillId);
        const agent = this.dependencies.engines.resolveAssistant?.(resolved.value.operation, resolvedSkillId);
        if (!agent || !generationConfigured)
            return failure({ code: APPLICATION_ERROR.EDITORIAL_CONFIGURATION_MISSING });

        const usesCapabilityLoop = Boolean(agent.streamAssistant && this.dependencies.capabilities);

        return success({ ...resolved.value, agent, usesCapabilityLoop });
    }


    private validateResolvedRequest(
        request: ReplayedAssistantRequest,
        operation: EditorialOperation | undefined,
        usesCapabilityLoop: boolean,
    ): AssistantPreparationResult<void> {
        if (!usesCapabilityLoop && operation === "translation" && !request.targetLanguage?.trim())
            return failure({ code: APPLICATION_ERROR.TARGET_LANGUAGE_REQUIRED });

        if (!usesCapabilityLoop && operation === "style_review" && this.dependencies.styleCorpus.getStyleCorpus().status !== "ready")
            return failure({ code: APPLICATION_ERROR.STYLE_CORPUS_REQUIRED });

        return success(undefined);
    }


}
