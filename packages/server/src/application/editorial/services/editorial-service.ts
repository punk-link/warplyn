import type { EditorialServiceStores } from "../composition/editorial-service-stores.js";
import { clearExpiredEditorialSession } from "../streaming/clear-expired-editorial-session.js";
import { completionGatedEvents } from "../streaming/completion-gated-events.js";
import {
    APPLICATION_ERROR,
    beginTimedTelemetryCapture,
    EDITORIAL_OPERATION,
    HTTP_STATUS,
    type Article,
    type EditorialOperation,
} from "@skladno/shared";
import { validateProposalResult } from "../proposals/proposal-result-policy.js";
import { ApplicationServiceError } from "../../errors/application-service-error.js";
import { prepareEditorialStream } from "../streaming/prepare-editorial-stream.js";
import type { EditorialStreamContext } from "../streaming/editorial-stream-context.js";
import { unwrapApplicationResult } from "../../errors/unwrap-application-result.js";
import type { EditorialEngineEvent } from "../engine/events/editorial-engine-event.js";
import { MODEL_EXECUTION_ERROR } from "../../model-execution/errors/model-execution-errors.js";
import { EDITORIAL_ENGINE_EVENT } from "../engine/events/editorial-engine-events.js";
import { ModelExecutionError } from "../../model-execution/errors/model-execution-error.js";
import type { EditorialEngineResolver } from "../engine/ports/editorial-engine-resolver.js";
import type { EditorialServiceRequest } from "../requests/editorial-service-request.js";
import { selectionContext } from "../streaming/editorial-selection-input.js";
import { getReusableFactFindings } from "../fact-checking/reusable-fact-findings.js";
import { persistFactCheckArtifact } from "../fact-checking/persist-fact-check-artifact.js";
import type { TelemetryObserver } from "../../telemetry/ports/telemetry-observer.js";
import { captureOperationOutcome, runAiFailureStage } from "../../telemetry/contracts/ai-failure-category.js";
import { beginAiOperation, withAiOperation } from "../../telemetry/contracts/ai-operation-context.js";
import { captureModelUsage } from "../../telemetry/model-usage.js";
import { reviewTypography } from "../style/typography/typography-review.js";
import { getEditorNoteGuidance } from "../../capabilities/contracts/editor-note-guidance.js";


type FactChecksStore = EditorialServiceStores["factChecks"];
type EditorialSessionStore = EditorialServiceStores["sessions"];
type EditorialArtifactsStore = EditorialServiceStores["artifacts"];


interface EditorialServiceRuntime {
    engines: EditorialEngineResolver;
    sessionContinuationEnabled: boolean;
}


function createEngineRequest(request: EditorialServiceRequest, context: EditorialStreamContext, factChecks: FactChecksStore) {
    return {
        operation: request.editorial.operation,
        article: request.articleContext.content ?? context.article.currentRevision.content,
        articleTitle: context.article.title,
        ...selectionContext(request),
        authorContext: (context.correction?.context ?? request.editorial.authorContext) +
            getRequestEditorNoteGuidance(request, context.article),
        ...(request.editorial.skillId ? { skillId: request.editorial.skillId } : {}),
        ...(request.editorial.skill ? { skill: request.editorial.skill } : {}),
        ...(request.articleContext.targetArticleCharacterLimit ? { targetArticleCharacterLimit: request.articleContext.targetArticleCharacterLimit } : {}),
        ...(context.style ? { styleProfile: context.style.profile, articleStyleRules: context.style.articleRules } : {}),
        ...(request.articleContext.targetLanguage ? { targetLanguage: request.articleContext.targetLanguage } : {}),
        ...(context.continuation?.previousResponseId ? { previousResponseId: context.continuation.previousResponseId } : {}),
        ...(context.operation.factCheck ? {
            reusableFactFindings: getReusableFactFindings(factChecks, request.articleContext.articleId),
            skipFactCheckClaim: request.factChecking?.skipClaim,
        } : {}),
    };
}


function getRequestEditorNoteGuidance(request: EditorialServiceRequest, article: Article): string {
    if (request.editorial.editorNoteGuidance !== undefined)
        return request.editorial.editorNoteGuidance;

    const content = article.currentRevision.content;
    if (!request.articleContext.selection)
        return getEditorNoteGuidance(article.editorNotes ?? [], content, { kind: "article" });

    const selected = request.articleContext.content;
    const start = selected ? content.indexOf(selected) : -1;
    if (!selected || start < 0 || content.lastIndexOf(selected) !== start)
        return "";

    return getEditorNoteGuidance(
        article.editorNotes ?? [],
        content,
        { kind: "selection", startOffset: start, endOffset: start + selected.length }
    );
}


function getEditorialArtifactKind(operation: EditorialOperation, factCheck: boolean): "fact-check" | "style-review" | "editorial-proposal" {
    if (factCheck)
        return "fact-check";

    return operation === EDITORIAL_OPERATION.STYLE_REVIEW ? "style-review" : "editorial-proposal";
}


function createEditorialArtifactMetadata(request: EditorialServiceRequest, context: EditorialStreamContext, event: Extract<EditorialEngineEvent, { type: typeof EDITORIAL_ENGINE_EVENT.COMPLETED }>, includeFactCheck = true) {
    return {
        requestId: request.requestId,
        operation: request.editorial.operation,
        authorContext: request.editorial.authorContext,
        ...(request.articleContext.targetLanguage ? { targetLanguage: request.articleContext.targetLanguage } : {}),
        responseId: event.responseId,
        proposal: event.text,
        ...(event.styleReview?.typography ? { baseContent: request.articleContext.content ?? context.article.currentRevision.content } : {}),
        styleProfile: event.styleReview?.profileSnapshot ?? context.style?.profile,
        articleStyleRules: context.style?.articleRules,
        findings: event.styleReview?.findings,
        ...(event.styleReview ? { styleReview: event.styleReview } : {}),
        ...(includeFactCheck ? { factCheck: event.factCheck } : {}),
        translation: event.translation,
        ...(context.correction ? { correctionSelection: context.correction.selection } : {}),
    };
}


function persistCompletedEditorialOutput(sessions: EditorialSessionStore, artifacts: EditorialArtifactsStore, factChecks: FactChecksStore, request: EditorialServiceRequest, context: EditorialStreamContext, sessionContinuationEnabled: boolean, event: Extract<EditorialEngineEvent, { type: typeof EDITORIAL_ENGINE_EVENT.COMPLETED }>): string {
    if (!context.operation.factCheck) {
        const artifact = artifacts.createEditorialArtifact(
            {
                articleId: request.articleContext.articleId,
                revisionId: context.article.currentRevisionId,
                kind: getEditorialArtifactKind(request.editorial.operation, context.operation.factCheck),
                content: JSON.stringify(createEditorialArtifactMetadata(request, context, event)),
            }
        );
        saveCompletedContinuation(sessions, request, context, sessionContinuationEnabled, event);
        return artifact.id;
    }

    return persistFactCheckArtifact(
        {
            artifacts,
            factChecks,
            articleId: request.articleContext.articleId,
            revisionId: context.article.currentRevisionId,
            metadata: createEditorialArtifactMetadata(request, context, event, false),
            factCheck: event.factCheck!,
        }
    ).artifactId;
}


function saveCompletedContinuation(
    sessions: EditorialSessionStore,
    request: EditorialServiceRequest,
    context: EditorialStreamContext,
    enabled: boolean,
    event: Extract<EditorialEngineEvent, { type: typeof EDITORIAL_ENGINE_EVENT.COMPLETED }>
): void {
    if (context.operation.translation || !enabled || !event.continuationToken || !context.continuation?.scope)
        return;

    try {
        sessions.saveEditorialSession(request.articleContext.articleId, { continuationToken: event.continuationToken, ...context.continuation.scope });
    } catch {
        return;
    }
}


async function* streamEditorialOperation(request: EditorialServiceRequest, context: EditorialStreamContext, factChecks: FactChecksStore, signal: AbortSignal, onCompleted: (event: Extract<EditorialEngineEvent, { type: typeof EDITORIAL_ENGINE_EVENT.COMPLETED }>) => string | undefined): AsyncIterable<EditorialEngineEvent> {
    let completed = false;
    for await (const event of completionGatedEvents(context.engine.stream(createEngineRequest(request, context, factChecks), signal))) {
        if (event.type !== EDITORIAL_ENGINE_EVENT.COMPLETED) {
            yield event;
            continue;
        }

        if (signal.aborted)
            return;

        completed = true;
        yield completeEditorialEvent(request, context, event, onCompleted);
    }

    if (!completed && !signal.aborted)
        throw new ModelExecutionError(MODEL_EXECUTION_ERROR.INCOMPLETE_STREAM, MODEL_EXECUTION_ERROR.INCOMPLETE_STREAM);
}


function completeEditorialEvent(
    request: EditorialServiceRequest,
    context: EditorialStreamContext,
    event: Extract<EditorialEngineEvent, { type: typeof EDITORIAL_ENGINE_EVENT.COMPLETED }>,
    onCompleted: (event: Extract<EditorialEngineEvent, { type: typeof EDITORIAL_ENGINE_EVENT.COMPLETED }>) => string | undefined,
): EditorialEngineEvent {
    const source = request.articleContext.content ?? context.article.currentRevision.content;
    const result = context.style
        ? { ...event, ...reviewTypography(source, event.text, context.style.profile, event.styleReview, Boolean(request.editorial.reviewMode)) }
        : event;
    validateProposalResult(source, result.text, request.editorial.skill?.execution, context.article.title, request.editorial.operation);
    const editorialArtifactId = onCompleted(result);

    return { ...result, ...(editorialArtifactId ? { editorialArtifactId } : {}) };
}


export class EditorialService {
    constructor(
        private readonly stores: EditorialServiceStores,
        private readonly runtime: EditorialServiceRuntime,
        private readonly telemetry?: TelemetryObserver,
    ) { }


    async *stream(request: EditorialServiceRequest, signal: AbortSignal): AsyncIterable<Exclude<EditorialEngineEvent, { type: typeof EDITORIAL_ENGINE_EVENT.FACT_CHECK_PROGRESS }>> {
        const observed = beginAiOperation(this.telemetry);
        yield* withAiOperation(observed.operationId, this.streamObserved(request, signal, observed));
    }


    private async *streamObserved(
        request: EditorialServiceRequest,
        signal: AbortSignal,
        observed: ReturnType<typeof beginTimedTelemetryCapture>,
    ): AsyncIterable<Exclude<EditorialEngineEvent, { type: typeof EDITORIAL_ENGINE_EVENT.FACT_CHECK_PROGRESS }>> {

        let context: EditorialStreamContext | undefined;
        try {
            const prepared = runAiFailureStage(
                this.telemetry,
                "request_preparation",
                () =>
                    unwrapApplicationResult(
                        prepareEditorialStream(
                            this.stores.articles,
                            this.stores.sessions,
                            this.stores.styleCorpus,
                            this.stores.factChecks,
                            this.runtime.engines,
                            this.runtime.sessionContinuationEnabled,
                            request
                        )
                    )
            );
            context = prepared;
            const events = streamEditorialOperation(
                request,
                prepared,
                this.stores.factChecks,
                signal,
                (event) => {
                    if (this.stores.articles.getArticle(request.articleContext.articleId)?.currentRevisionId !== prepared.article.currentRevisionId)
                        throw new ApplicationServiceError(APPLICATION_ERROR.REVISION_CONFLICT, HTTP_STATUS.CONFLICT);

                    return persistCompletedEditorialOutput(
                        this.stores.sessions,
                        this.stores.artifacts,
                        this.stores.factChecks,
                        request,
                        prepared,
                        this.runtime.sessionContinuationEnabled,
                        event,
                    );
                },
            );

            for await (const event of events) {
                if (event.type !== EDITORIAL_ENGINE_EVENT.FACT_CHECK_PROGRESS)
                    yield event;
            }

            captureOperationOutcome(observed, request.editorial.operation, signal.aborted);
            if (!signal.aborted)
                captureModelUsage(observed, context.engine, "text_generation");
        } catch (error) {
            clearExpiredEditorialSession(this.stores.sessions, request.articleContext.articleId, context, error);

            captureOperationOutcome(observed, request.editorial.operation, signal.aborted, true, error);
            throw error;
        }
    }


    async *streamStaged(request: EditorialServiceRequest, signal: AbortSignal): AsyncIterable<EditorialEngineEvent> {
        const context = unwrapApplicationResult(
            prepareEditorialStream(
                this.stores.articles,
                this.stores.sessions,
                this.stores.styleCorpus,
                this.stores.factChecks,
                this.runtime.engines,
                this.runtime.sessionContinuationEnabled,
                request,
            )
        );

        try {
            yield* streamEditorialOperation(request, context, this.stores.factChecks, signal, () => undefined);
        } catch (error) {
            clearExpiredEditorialSession(this.stores.sessions, request.articleContext.articleId, context, error);

            throw error;
        }
    }
}
