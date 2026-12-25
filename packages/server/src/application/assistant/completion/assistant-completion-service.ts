import { APPLICATION_ERROR, ASSISTANT_EVENT, HTTP_STATUS, type AssistantEditCandidate, type AssistantEditorialResult, type AssistantEvent, type AssistantResponseKind, type FactCheck } from "@skladno/shared";

import { ApplicationServiceError } from "../../errors/application-service-error.js";
import type { AssistantArtifactPolicy } from "./assistant-artifact-policy.js";
import { EDITORIAL_CAPABILITY } from "../capabilities/catalog/editorial-capability-catalog.js";
import type { CompletionEvent } from "./completion-event.js";
import type { PreparedAssistantRequest } from "../requests/preparation/prepared-assistant-request.js";
import type { FactChecksStore } from "../fact-checks-store.js";
import type { ArticleStore } from "../../articles/article-store.js";
import type { StyleCorpusStore } from "../../capabilities/contracts/style-corpus-store.js";
import type { AssistantArtifactStore } from "../assistant-artifact-store.js";
import type { AssistantStore } from "../assistant-store.js";
import type { EditorialCapabilityCatalog } from "../capabilities/catalog/editorial-capability-catalog.js";


export function getCompletedContent(request: PreparedAssistantRequest, text: string): string {
    const capability = request.execution.completedCapability;
    if (request.scope.kind !== "selection" || !capability || capability === EDITORIAL_CAPABILITY.FACT_CHECK)
        return text;

    return `${request.article.content.slice(0, request.scope.startOffset)}${text}${request.article.content.slice(request.scope.endOffset)}`;
}


export function getEditCandidate(
    request: PreparedAssistantRequest,
    event: CompletionEvent,
    policy: Pick<AssistantArtifactPolicy, "preservesProtectedContent">
): AssistantEditCandidate | undefined {
    if (!request.editCandidateAuthorized || request.execution.completedCapability !== EDITORIAL_CAPABILITY.GENERATE_PROPOSAL || !event.text.trim())
        return undefined;

    const source = request.scope.kind === "selection"
        ? request.article.content.slice(request.scope.startOffset, request.scope.endOffset)
        : request.article.content;
    const replacement = event.text;
    const lineEndingPattern = /(?:^|\n)\s*(?:option|version|alternative)\s*[12]\s*[:.)]/i;
    if (replacement === source || lineEndingPattern.test(replacement) || !policy.preservesProtectedContent(source, replacement))
        return undefined;

    return request.scope.kind === "selection"
        ? { target: "selection", original: source, replacement }
        : { target: "article", replacement };
}


export function getResponseKind(capability?: string): AssistantResponseKind {
    switch (capability) {
        case EDITORIAL_CAPABILITY.FACT_CHECK:
            return "findings_prepared";
        case EDITORIAL_CAPABILITY.STYLE_REVIEW:
            return "proposal_and_findings_prepared";
        case EDITORIAL_CAPABILITY.TRANSLATE:
            return "translation_proposal_prepared";
        case EDITORIAL_CAPABILITY.GENERATE_PROPOSAL:
            return "proposal_prepared";
        default:
            return "editorial_conversation";
    }
}


export class AssistantCompletionService {
    constructor(
        private readonly dependencies: {
            articles: Pick<ArticleStore, "getArticle">;
            assistant: AssistantStore;
            styleCorpus: StyleCorpusStore;
            artifacts: AssistantArtifactStore;
            factChecks: FactChecksStore;
            capabilities?: EditorialCapabilityCatalog;
        },
        readonly policy: AssistantArtifactPolicy
    ) { }


    persist(request: PreparedAssistantRequest, event: CompletionEvent): Omit<Extract<AssistantEvent, { type: typeof ASSISTANT_EVENT.COMPLETED }>, "type" | "requestId"> {
        return this.dependencies.assistant.completeRun(() => this.persistInTransaction(request, event));
    }


    persistPartialFactCheck(request: PreparedAssistantRequest, completedFindings: FactCheck): Omit<Extract<AssistantEvent, { type: typeof ASSISTANT_EVENT.COMPLETED }>, "type" | "requestId"> {
        return this.dependencies.assistant.completeRun(
            () => {
                const article = this.dependencies.articles.getArticle(request.articleId);
                if (!article || article.currentRevisionId !== request.scope.baseRevisionId)
                    throw new ApplicationServiceError(APPLICATION_ERROR.REVISION_CONFLICT, HTTP_STATUS.CONFLICT);

                const incomplete = request.execution.completedCapability !== EDITORIAL_CAPABILITY.FACT_CHECK || Boolean(completedFindings.incomplete);
                const responseKind = incomplete ? "findings_partial" : "findings_prepared";
                const factCheck = { ...completedFindings, ...(incomplete ? { incomplete: true } : {}) };
                const persisted = this.policy.persistFactCheck(
                    {
                        articleId: request.articleId,
                        revisionId: request.scope.baseRevisionId,
                        metadata: { requestId: request.requestId, partial: incomplete },
                        factCheck,
                    }
                );
                const message = this.dependencies.assistant.completeRequest(
                    {
                        requestId: request.requestId,
                        articleId: request.articleId,
                        ...(request.resolvedSkillId ? { skillId: request.resolvedSkillId } : {}),
                        responseKind,
                        content: "",
                        editorialArtifactId: persisted.artifactId,
                    }
                );

                if (request.execution.usesCapabilityLoop && incomplete)
                    this.dependencies.assistant.setExecution(request.requestId, EDITORIAL_CAPABILITY.FACT_CHECK, "failed");

                return { responseKind, messageId: message.id, editorialArtifactId: persisted.artifactId, result: { factCheck: persisted.factCheck } };
            }
        );
    }


    private persistInTransaction(request: PreparedAssistantRequest, event: CompletionEvent): Omit<Extract<AssistantEvent, { type: typeof ASSISTANT_EVENT.COMPLETED }>, "type" | "requestId"> {
        const article = this.dependencies.articles.getArticle(request.articleId);
        if (!article || article.currentRevisionId !== request.scope.baseRevisionId)
            throw new ApplicationServiceError(APPLICATION_ERROR.REVISION_CONFLICT, HTTP_STATUS.CONFLICT);

        const styleReview = this.policy.scopeTypographyReview(request.article.content, event.text, event.styleReview, request.scope);
        event = { ...event, ...(styleReview ? { styleReview } : {}) };

        const metadataChanged = this.applyPendingActions(request);
        const editCandidate = getEditCandidate(request, event, this.policy);
        const directEdit = Boolean(editCandidate && request.editMode === "direct" && request.directEditAuthorized);
        const content = getCompletedContent(request, event.text);
        const responseKind = event.factCheck?.incomplete ? "findings_partial" : getResponseKind(request.execution.completedCapability);
        const kind = directEdit ? "edit_applied" : responseKind;
        const artifact = directEdit ? {} : this.createCompletionArtifact(request, event, content);

        return this.persistResponse({ request, event, content, editCandidate, directEdit, kind, artifact, metadataChanged });
    }


    private persistResponse(input: { request: PreparedAssistantRequest; event: CompletionEvent; content: string; editCandidate?: AssistantEditCandidate; directEdit: boolean; kind: AssistantResponseKind; artifact: { id?: string; factCheck?: FactCheck }; metadataChanged: boolean }): Omit<Extract<AssistantEvent, { type: typeof ASSISTANT_EVENT.COMPLETED }>, "type" | "requestId"> {
        const { request, event, content, editCandidate, directEdit, kind, artifact, metadataChanged } = input;
        const result = this.getCompletionResult(request, event, content, artifact.factCheck, metadataChanged);
        const reply = {
            requestId: request.requestId,
            articleId: request.articleId,
            ...(request.resolvedSkillId ? { skillId: request.resolvedSkillId } : {}),
            responseKind: kind,
            content: !request.execution.completedCapability || event.alternatives ? content : "",
            proposalContent: directEdit ? undefined : result?.proposal,
            editorialArtifactId: artifact.id,
            ...(editCandidate ? { editCandidate, directEdit } : {}),
        };
        const message = this.dependencies.assistant.completeRequest(reply);

        const completedResult = message.appliedEdit ? { articleChanged: true } : result;

        return { responseKind: kind, messageId: message.id, ...(artifact.id ? { editorialArtifactId: artifact.id } : {}), ...(completedResult ? { result: completedResult } : {}) };
    }


    private applyPendingActions(request: PreparedAssistantRequest): boolean {
        let metadataChanged = false;
        for (const action of request.execution.pendingActions) {
            this.dependencies.capabilities!
                .executeAction(
                    action.capability,
                    {
                        articleId: request.articleId,
                        baseRevisionId: request.scope.baseRevisionId,
                        authorizedActions: request.execution.authorizedActions
                    },
                    action.input
                );

            metadataChanged ||=
                action.capability === EDITORIAL_CAPABILITY.RENAME_ARTICLE ||
                action.capability === EDITORIAL_CAPABILITY.CHANGE_ARTICLE_LANGUAGE ||
                action.capability === EDITORIAL_CAPABILITY.ASSIGN_PUBLISHING_PROFILE ||
                action.capability === EDITORIAL_CAPABILITY.SET_ARTICLE_STYLE_RULES;
        }

        return metadataChanged;
    }


    private createCompletionArtifact(request: PreparedAssistantRequest, event: CompletionEvent, content: string): { id?: string; factCheck?: FactCheck } {
        if (!request.execution.completedCapability || event.alternatives)
            return {};

        const metadata = {
            requestId: request.requestId,
            ...(request.resolvedSkillId ? { resolvedSkillId: request.resolvedSkillId } : {}),
            capability: request.execution.completedCapability,
            ...(request.explicitSkillId ? { skillSource: "explicit" } : {}),
            createAuthorGuidance: request.authorMessage,
            scope: request.scope,
            responseId: event.responseId,
            proposal: content,
            ...(event.styleReview ? { styleReview: event.styleReview, baseContent: request.article.content } : {}),
            ...(request.execution.completedCapability === EDITORIAL_CAPABILITY.STYLE_REVIEW
                ? { styleProfile: event.styleReview?.profileSnapshot, articleStyleRules: event.styleReview?.articleRules?.join("\n") }
                : {}
            ),
            translation: event.translation
        };
        if (request.execution.completedCapability === EDITORIAL_CAPABILITY.FACT_CHECK && event.factCheck) {
            const input = {
                artifacts: this.dependencies.artifacts,
                factChecks: this.dependencies.factChecks,
                articleId: request.articleId,
                revisionId: request.scope.baseRevisionId,
                metadata,
                factCheck: event.factCheck,
            };
            const persisted = this.policy.persistFactCheck(input);
            return { id: persisted.artifactId, factCheck: persisted.factCheck };
        }

        return {
            id: this.dependencies.artifacts.createEditorialArtifact(
                {
                    articleId: request.articleId,
                    revisionId: request.scope.baseRevisionId,
                    kind: "assistant-proposal",
                    content: JSON.stringify({ ...metadata, findings: event.styleReview }),
                }
            ).id,
        };
    }


    private getCompletionResult(request: PreparedAssistantRequest, event: CompletionEvent, content: string, factCheck: FactCheck | undefined, metadataChanged: boolean): AssistantEditorialResult | undefined {
        if (!request.execution.completedCapability && !metadataChanged)
            return undefined;

        return {
            ...(event.alternatives ? { alternatives: event.alternatives } : {}),
            ...(metadataChanged ? { metadataChanged: true } : {}),
            ...this.getCapabilityResult(request, event, content, factCheck),
        };
    }


    private getCapabilityResult(
        request: PreparedAssistantRequest,
        event: CompletionEvent,
        content: string,
        factCheck: FactCheck | undefined,
    ): AssistantEditorialResult {
        switch (request.execution.completedCapability) {
            case EDITORIAL_CAPABILITY.FACT_CHECK:
                return factCheck ? { factCheck } : {};
            case EDITORIAL_CAPABILITY.STYLE_REVIEW:
                return this.getStyleReviewResult(event, content);
            case EDITORIAL_CAPABILITY.TRANSLATE:
                return event.translation ? { translation: { metadata: event.translation, content } } : {};
            case EDITORIAL_CAPABILITY.GENERATE_PROPOSAL:
                return { proposal: content };
            default:
                return {};
        }
    }


    private getStyleReviewResult(event: CompletionEvent, content: string): AssistantEditorialResult {
        return { proposal: content, ...(event.styleReview ? { styleReview: event.styleReview } : {}) };
    }
}
