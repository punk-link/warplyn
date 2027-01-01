import { type LanguageModel } from "ai";
import { assistantConversationLimits } from "../../application/assistant/agent/assistant-conversation-limits.js";
import type { AssistantAgent } from "../../application/assistant/agent/ports/assistant-agent.js";
import type { ModelMessage } from "../../application/model-execution/contracts/model-message.js";
import { prepareModelRequest } from "../model-execution/invocation/prepare-model-request.js";
import { AiSdkModelStreamExecutor } from "../model-execution/invocation/ai-sdk-model-stream-executor.js";
import { randomUUID } from "node:crypto";
import { type AiProvider, type ModelExecutionPolicy, type TelemetryCaptureSource } from "@skladno/shared";

import type { AssistantConversationRequest } from "../../application/assistant/agent/requests/assistant-conversation-request.js";
import type { AssistantAgentRequest } from "../../application/assistant/agent/requests/assistant-agent-request.js";
import type { AssistantAgentEvent } from "../../application/assistant/agent/events/assistant-agent-event.js";
import { MODEL_EXECUTION_ERROR } from "../../application/model-execution/errors/model-execution-errors.js";
import { ASSISTANT_AGENT_EVENT } from "../../application/assistant/agent/events/assistant-agent-events.js";
import { ModelExecutionError } from "../../application/model-execution/errors/model-execution-error.js";
import { getBoundedArticleContext } from "../model-execution/budgets/bounded-model-context.js";
import { formatSelectionContext } from "../../application/capabilities/contracts/selection-context.js";
import { getContinuationToken, isAcceptedFinish, createProviderError } from "../model-execution/providers/ai-sdk-provider.js";
import { AiSdkAssistantExecutor } from "./ai-sdk-assistant-executor.js";
import { AssistantInstructionSource } from "../instructions/assistant-instruction-source.js";


interface AiSdkAssistantAgentOptions {
    telemetry?: TelemetryCaptureSource;
    provider: AiProvider;
    languageModel: LanguageModel;
    continuationScope?: { connectionId: string; provider: AiProvider; model: string };
    storeResponses: boolean;
    executionPolicy?: ModelExecutionPolicy;
    reasoningEffort?: "low" | "medium" | "high";
    instructionSource?: AssistantInstructionSource;
}


export class AiSdkAssistantAgent implements AssistantAgent {
    readonly continuationScope;


    private readonly assistant;


    private readonly instructionSource: AssistantInstructionSource;


    constructor(private readonly options: AiSdkAssistantAgentOptions) {
        this.continuationScope = options.continuationScope;
        this.instructionSource = options.instructionSource ?? new AssistantInstructionSource();
        this.assistant = new AiSdkAssistantExecutor({ ...options, instructionSource: this.instructionSource });
    }


    async *streamConversation(request: AssistantConversationRequest, signal: AbortSignal): AsyncIterable<AssistantAgentEvent> {
        try {
            const conversationInstructions = this.instructionSource.renderComposition({ name: "chatReply", scope: request.scope }).text;
            const messages: ModelMessage[] = [{ role: "system", content: conversationInstructions }];

            if (request.article)
                messages.push(
                    {
                        role: request.scope === "selection" ? "user" : "system",
                        content: this.instructionSource.render(
                            request.scope === "selection" ? "assistant.selected-context" : "assistant.article-context",
                            { article: getBoundedArticleContext(request.article) }
                        ).text +
                        formatSelectionContext(request.selectionContext)
                    }
                );

            messages.push(
                ...request.history.slice(-assistantConversationLimits.maxHistoryMessages).map(
                    (turn): ModelMessage => ({
                        role: turn.role === "author" ? "user" : "assistant",
                        content: turn.content,
                    })
                )
            );
            messages.push({ role: "user", content: request.message });

            yield* this.streamProposal(messages, signal);
        } catch (error) {
            if (error instanceof ModelExecutionError || signal.aborted)
                throw error;

            throw createProviderError(error, false);
        }
    }


    async *streamAssistant(request: AssistantAgentRequest, signal: AbortSignal): AsyncIterable<AssistantAgentEvent> {
        try {
            yield* this.assistant.stream(request, signal);
        } catch (error) {
            if (error instanceof ModelExecutionError || signal.aborted)
                throw error;

            throw createProviderError(error, false);
        }
    }


    private createGenerationOptions({ messages, signal, previousResponseId }: { messages: ModelMessage[]; signal: AbortSignal; previousResponseId?: string }) {
        return prepareModelRequest({ messages, signal, previousResponseId }, this.options);
    }


    private async *streamProposal(messages: ModelMessage[], signal: AbortSignal, previousResponseId?: string): AsyncIterable<AssistantAgentEvent> {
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
                    yield { type: ASSISTANT_AGENT_EVENT.TEXT_DELTA, delta: part.text };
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

        yield { type: ASSISTANT_AGENT_EVENT.COMPLETED, responseId: randomUUID(), ...(token ? { continuationToken: token } : {}), text };
    }


}
