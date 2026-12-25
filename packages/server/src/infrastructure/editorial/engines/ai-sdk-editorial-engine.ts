import { type LanguageModel } from "ai";
import type { ModelMessage } from "../../../application/model-execution/model-message.js";
import { prepareModelRequest } from "../../model-execution/invocation/prepare-model-request.js";
import { AiSdkStructuredRequestExecutor } from "../../model-execution/invocation/ai-sdk-structured-request-executor.js";
import { AiSdkModelStreamExecutor } from "../../model-execution/invocation/ai-sdk-model-stream-executor.js";
import { randomUUID } from "node:crypto";
import { BUILT_IN_SKILL, EDITORIAL_OPERATION, type AiProvider, type ModelExecutionPolicy, type TelemetryCaptureSource } from "@skladno/shared";

import type { EditorialEngine } from "../../../application/editorial/engine/editorial-engine.js";
import type { EditorialEngineEvent } from "../../../application/editorial/engine/editorial-engine-event.js";
import { MODEL_EXECUTION_ERROR } from "../../../application/model-execution/errors/model-execution-errors.js";
import { EDITORIAL_ENGINE_EVENT } from "../../../application/editorial/engine/editorial-engine-events.js";
import { ModelExecutionError } from "../../../application/model-execution/errors/model-execution-error.js";
import type { EditorialEngineRequest } from "../../../application/editorial/engine/editorial-engine-request.js";
import { protectArticleSpans, restoreProtectedSpans } from "../../../application/editorial/translation/translation.js";
import { createEditorialMessages } from "../../instructions/create-editorial-messages.js";
import { getBuiltInSkillInstructions } from "../../instructions/built-in-skill-instructions.js";
import { streamFactCheck } from "../workflows/fact-check-workflow.js";
import type { FactCheckProvider } from "../adapters/fact-checking/fact-check-provider.js";
import { getBoundedArticleContext } from "../../model-execution/budgets/bounded-model-context.js";
import { getContinuationToken, isAcceptedFinish, createProviderError } from "../../model-execution/providers/ai-sdk-provider.js";
import { mapStyleReview, styleReviewSchema, translationSchema } from "./ai-sdk-editorial-output.js";
import { AssistantInstructionSource } from "../../instructions/assistant-instruction-source.js";


interface AiSdkEditorialEngineOptions {
    telemetry?: TelemetryCaptureSource;
    provider: AiProvider;
    languageModel: LanguageModel;
    factCheckProvider?: FactCheckProvider;
    continuationScope?: { connectionId: string; provider: AiProvider; model: string };
    storeResponses: boolean;
    executionPolicy?: ModelExecutionPolicy;
    reasoningEffort?: "low" | "medium" | "high";
    instructionSource?: AssistantInstructionSource;
}


export class AiSdkEditorialEngine implements EditorialEngine {
    readonly continuationScope;


    private readonly instructionSource: AssistantInstructionSource;


    constructor(private readonly options: AiSdkEditorialEngineOptions) {
        this.continuationScope = options.continuationScope;
        this.instructionSource = options.instructionSource ?? new AssistantInstructionSource();
    }


    async *stream(request: EditorialEngineRequest, signal: AbortSignal): AsyncIterable<EditorialEngineEvent> {
        try {
            yield* this.streamOperation(request, signal);
        } catch (error) {
            if (error instanceof ModelExecutionError || signal.aborted)
                throw error;

            throw createProviderError(error, Boolean(request.previousResponseId));
        }
    }


    private async *streamOperation(request: EditorialEngineRequest, signal: AbortSignal): AsyncIterable<EditorialEngineEvent> {
        switch (request.operation) {
            case EDITORIAL_OPERATION.FACT_CHECK:
                yield* this.streamFactCheck(request, signal);
                return;
            case EDITORIAL_OPERATION.STYLE_REVIEW:
                yield* this.streamStyleReview(request, signal);
                return;
            case EDITORIAL_OPERATION.TRANSLATION:
                yield* this.streamTranslation(request, signal);
                return;
            default:
                yield* this.streamProposalRequest(request, signal);
        }
    }


    private async *streamFactCheck(request: EditorialEngineRequest, signal: AbortSignal): AsyncIterable<EditorialEngineEvent> {
        const provider = this.options.factCheckProvider;
        if (!provider)
            throw new ModelExecutionError(MODEL_EXECUTION_ERROR.INVALID_OUTPUT, MODEL_EXECUTION_ERROR.INVALID_OUTPUT);

        yield* streamFactCheck(
            {
                request: {
                    article: getBoundedArticleContext(request.article),
                    instructions: request.skill?.instructions ?? getBuiltInSkillInstructions(BUILT_IN_SKILL.FACT_CHECKING),
                    reusableFactFindings: request.reusableFactFindings,
                    skipFactCheckClaim: request.skipFactCheckClaim,
                },
                signal,
                provider,
            }
        );
    }


    private async *streamProposalRequest(request: EditorialEngineRequest, signal: AbortSignal): AsyncIterable<EditorialEngineEvent> {
        const modelMessage = createEditorialMessages(
            {
                operation: request.operation,
                article: request.article,
                articleTitle: request.articleTitle,
                authorContext: request.authorContext,
                skillId: request.skillId,
                skill: request.skill,
                surroundingArticleCharacterCount: request.surroundingArticleCharacterCount,
                selectionContext: request.selectionContext,
                targetArticleCharacterLimit: request.targetArticleCharacterLimit,
                ...(request.articleSelection
                    ? { articleSelection: true, selectionContextPolicy: this.getSelectionContextPolicy() }
                    : { articleSelection: false }),
            },
            undefined,
            this.instructionSource
        );

        yield* this.streamProposal(modelMessage, signal, request.previousResponseId);
    }


    private createGenerationOptions({ messages, signal, previousResponseId }: { messages: ModelMessage[]; signal: AbortSignal; previousResponseId?: string }) {
        return prepareModelRequest({ messages, signal, previousResponseId }, this.options);
    }


    private async *streamProposal(messages: ModelMessage[], signal: AbortSignal, previousResponseId?: string): AsyncIterable<EditorialEngineEvent> {
        const executor = new AiSdkModelStreamExecutor(
            this.createGenerationOptions({ messages, signal, previousResponseId }),
            (metadata) => getContinuationToken({ provider: this.options.provider, storeResponses: this.options.storeResponses, metadata }),
            { replaySafe: !previousResponseId, policy: this.options.executionPolicy }
        );
        let text = "";
        let finished = false;
        let token: string | undefined;

        for await (const part of executor.stream(signal)) {
            switch (part.type) {
                case "text":
                    text += part.text;
                    yield { type: EDITORIAL_ENGINE_EVENT.TEXT_DELTA, delta: part.text };
                    break;
                case "failed":
                    throw createProviderError(part.error, Boolean(previousResponseId));
                case "finished":
                    finished ||= isAcceptedFinish(part.finishReason);
                    token = part.continuation;
                    break;
                case "aborted":
                    throw new ModelExecutionError(MODEL_EXECUTION_ERROR.INCOMPLETE_STREAM, MODEL_EXECUTION_ERROR.INCOMPLETE_STREAM);
            }
        }

        if (!finished || !text.trim())
            throw new ModelExecutionError(MODEL_EXECUTION_ERROR.INCOMPLETE_STREAM, MODEL_EXECUTION_ERROR.INCOMPLETE_STREAM);

        yield { type: EDITORIAL_ENGINE_EVENT.COMPLETED, responseId: randomUUID(), ...(token ? { continuationToken: token } : {}), text };
    }


    private async *streamStyleReview(request: EditorialEngineRequest, signal: AbortSignal): AsyncIterable<EditorialEngineEvent> {
        if (!request.styleProfile)
            throw new ModelExecutionError(MODEL_EXECUTION_ERROR.INVALID_OUTPUT, MODEL_EXECUTION_ERROR.INVALID_OUTPUT);

        const result = await new AiSdkStructuredRequestExecutor(
            {
                ...this.createGenerationOptions(
                    {
                        messages: createEditorialMessages(
                            {
                                operation: request.operation,
                                article: getBoundedArticleContext(request.article),
                                articleTitle: request.articleTitle,
                                selectionContext: request.selectionContext,
                                authorContext: request.authorContext,
                                skill: request.skill,
                                styleProfile: request.styleProfile,
                                articleStyleRules: request.articleStyleRules,
                                ...(request.articleSelection
                                    ? { articleSelection: true, selectionContextPolicy: this.getSelectionContextPolicy() }
                                    : { articleSelection: false }),
                            },
                            undefined,
                            this.instructionSource
                        ),
                        signal,
                        previousResponseId: request.previousResponseId,
                    }
                ),
            },
            (metadata) => getContinuationToken({ provider: this.options.provider, storeResponses: this.options.storeResponses, metadata }),
            !request.previousResponseId,
            this.options.executionPolicy
        ).generate(styleReviewSchema);

        if (!result.output || !isAcceptedFinish(result.finishReason))
            throw new ModelExecutionError(MODEL_EXECUTION_ERROR.INVALID_OUTPUT, MODEL_EXECUTION_ERROR.INVALID_OUTPUT);

        const token = result.continuation;
        yield {
            type: EDITORIAL_ENGINE_EVENT.COMPLETED,
            responseId: randomUUID(),
            ...(token ? { continuationToken: token } : {}),
            text: result.output.proposal,
            styleReview: mapStyleReview(result.output, request.styleProfile, request.articleStyleRules),
        };
    }


    private async *streamTranslation(request: EditorialEngineRequest, signal: AbortSignal): AsyncIterable<EditorialEngineEvent> {
        const targetLanguage = request.targetLanguage?.trim();
        if (!targetLanguage)
            throw new ModelExecutionError(MODEL_EXECUTION_ERROR.INVALID_OUTPUT, MODEL_EXECUTION_ERROR.INVALID_OUTPUT);

        const protectedArticle = protectArticleSpans(getBoundedArticleContext(request.article));
        const protectedTitle = protectArticleSpans(request.articleTitle ?? "");
        const editorialMessage = createEditorialMessages(
            {
                operation: request.operation,
                article: protectedArticle.protectedText,
                articleTitle: protectedTitle.protectedText,
                authorContext: request.authorContext,
                styleProfile: request.styleProfile,
                skill: request.skill,
                targetLanguage
            },
            undefined,
            this.instructionSource
        );
        const result = await new AiSdkStructuredRequestExecutor(
            {
                ...this.createGenerationOptions(
                    {
                        messages: editorialMessage,
                        signal,
                    }
                ),
            },
            (metadata) => getContinuationToken({ provider: this.options.provider, storeResponses: this.options.storeResponses, metadata }),
            true,
            this.options.executionPolicy
        )
            .generate(translationSchema(targetLanguage));

        if (!result.output || !isAcceptedFinish(result.finishReason) || result.output.targetLanguage.trim() !== targetLanguage)
            throw new ModelExecutionError(MODEL_EXECUTION_ERROR.INVALID_OUTPUT, MODEL_EXECUTION_ERROR.INVALID_OUTPUT);

        const text = restoreProtectedSpans(result.output.translation, protectedArticle.protectedSpans);
        const title = restoreProtectedSpans(result.output.title, protectedTitle.protectedSpans);
        if (!text || title === undefined)
            throw new ModelExecutionError(MODEL_EXECUTION_ERROR.INVALID_OUTPUT, MODEL_EXECUTION_ERROR.INVALID_OUTPUT);

        const token = result.continuation;

        yield {
            type: EDITORIAL_ENGINE_EVENT.COMPLETED,
            responseId: randomUUID(),
            ...(token ? { continuationToken: token } : {}),
            text,
            translation: { targetLanguage, protectedSpans: protectedArticle.protectedSpans, title }
        };
    }


    private getSelectionContextPolicy(): string {
        return this.instructionSource.render("assistant.selection-context-policy", {}).text;
    }
}
