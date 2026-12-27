import { success, type ApplicationResult } from "../../../errors/application-result.js";
import { unwrapApplicationResult } from "../../../errors/unwrap-application-result.js";

import type { StyleCorpusStore } from "../../../capabilities/ports/style-corpus-store.js";
import type { AssistantAgentEvent } from "../../agent/events/assistant-agent-event.js";
import { MODEL_EXECUTION_ERROR } from "../../../model-execution/errors/model-execution-errors.js";
import { ModelExecutionError } from "../../../model-execution/errors/model-execution-error.js";
import type { FactChecksStore } from "../../ports/fact-checks-store.js";
import type { AssistantStore } from "../../ports/assistant-store.js";
import { getConversationHistory } from "../conversation-history.js";
import type { PreparedAssistantRequest } from "../preparation/prepared-assistant-request.js";
import { getSelectionContext } from "../../../capabilities/contracts/selection-context.js";
import { getEditorNoteGuidance } from "../../../capabilities/contracts/editor-note-guidance.js";


export function streamAssistantEngineEvents(
    request: PreparedAssistantRequest,
    stores: { assistant: AssistantStore; styleCorpus: StyleCorpusStore; factChecks: FactChecksStore },
    signal: AbortSignal
): AsyncIterable<AssistantAgentEvent> {
    return unwrapApplicationResult(prepareAssistantEngineStream(request, stores, signal));
}


function prepareAssistantEngineStream(
    request: PreparedAssistantRequest,
    stores: Parameters<typeof streamAssistantEngineEvents>[1],
    signal: AbortSignal,
): ApplicationResult<AsyncIterable<AssistantAgentEvent>> {
    if (!request.resolvedSkillId)
        return success(streamAssistantConversation(request, stores.assistant, getAssistantArticleExcerpt(request), signal));

    if (!request.execution.streamGeneration)
        throw new ModelExecutionError(MODEL_EXECUTION_ERROR.INVALID_OUTPUT, MODEL_EXECUTION_ERROR.INVALID_OUTPUT);

    return success(request.execution.streamGeneration(request, signal));
}


export function getAssistantArticleExcerpt(request: PreparedAssistantRequest): string {
    return request.scope.kind === "selection"
        ? request.article.content.slice(request.scope.startOffset, request.scope.endOffset)
        : request.article.content;
}


function streamAssistantConversation(
    request: PreparedAssistantRequest,
    assistant: AssistantStore,
    excerpt: string,
    signal: AbortSignal
): AsyncIterable<AssistantAgentEvent> {
    return request.execution.agent.streamConversation(
        {
            message: request.authorMessage + getEditorNoteGuidance(request.article.editorNotes ?? [], request.article.content, request.scope),
            article: excerpt,
            scope: request.scope.kind,
            ...(request.scope.kind === "selection" ? {
                selectionContext: getSelectionContext(request.article.content, request.scope.startOffset, request.scope.endOffset),
            } : {}),
            history: getConversationHistory(assistant, request.articleId)
        },
        signal
    );
}
