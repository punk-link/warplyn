import type { AssistantRequestActionsOptions } from "./assistant-request-actions-options.js";
import { clearAssistantRequestFeedback, clearRetryFeedback, runRequest, removeArticleValue } from "./assistant-request-feedback.js";
export { clearAssistantRequestFeedback } from "./assistant-request-feedback.js";
import {
    ASSISTANT_EVENT,
    ApplicationClientError,
    failure,
    success,
    type ArticleRevision,
    type Result,
    type NewAssistantRequest,
} from "@skladno/shared";
import { useCallback } from "react";
import type { ArticleWorkspaceState } from "../../articles/article-workspace-state.js";
import { getProviderLanguageName } from "../../editorial/editorial-language.js";
import { runTranslationBatch } from "../../translations/translation-request-batch.js";
import {
    fingerprintArticleContent,
    isUsableSelectionRange,
    requestedTranslationLanguages,
    type AssistantSelectionScope,
} from "../selection/assistant-selection.js";
import { AssistantRequestStore } from "./use-assistant-request-store.js";
export { useAssistantRequestStore, type AssistantRequestStore, type AssistantRequestStatus } from "./use-assistant-request-store.js";


type SelectedArticle = NonNullable<ArticleWorkspaceState["selectedArticle"]>;


async function performNewAssistantRequest(
    { options, article, authorMessage, explicitSkillId, targetLanguage, skillOffset, batch }: {
        options: AssistantRequestActionsOptions;
        article: SelectedArticle;
        authorMessage: string;
        explicitSkillId: string | undefined;
        targetLanguage: string | undefined;
        skillOffset: number | undefined;
        batch?: { revision: ArticleRevision; controller: AbortController };
    }
) {
    const requestId = crypto.randomUUID();
    appendPendingMessage(
        {
            store: options.store,
            articleId: article.id,
            requestId,
            authorMessage,
            explicitSkillId,
            skillOffset,
            targetLanguage,
            selection: options.selection,
        }
    );

    const selectedSkill = explicitSkillId ? (await options.client.listAssistantSkills()).find((skill) => skill.reference.id === explicitSkillId) : undefined;
    const creatorRequest = selectedSkill?.execution?.capability === "manage_skills";
    const saved = creatorRequest || batch ? undefined : await options.workspace.save(article.id);
    const revision = batch?.revision ?? saved ?? article.currentRevision;
    if (!batch)
        clearAssistantRequestFeedback(options.store, article.id);

    options.store.status.setStateByArticle((states) => ({ ...states, [article.id]: "streaming" }));
    options.store.conversation.setFactCheckClaimsByArticle((claims) => ({ ...claims, [article.id]: [] }));
    const controller = batch?.controller ?? options.store.execution.controllers.current.get(article.id) ?? new AbortController();
    options.store.execution.controllers.current.set(article.id, controller);
    const validatedSelection = await validateRequestSelection(creatorRequest, options.selection, article.id, revision.content);
    if (!validatedSelection.ok)
        throw new ApplicationClientError("assistant_selection_invalid", undefined, 400);

    const matchingSelection = validatedSelection.value;
    const input = createNewRequestInput(
        { requestId, authorMessage, explicitSkillId, skillOffset },
        options.intl.locale,
        revision,
        matchingSelection,
        targetLanguage,
    );
    await streamNewAssistantRequest(options, article, revision, input, controller, Boolean(batch));
}


async function streamNewAssistantRequest(
    options: AssistantRequestActionsOptions,
    article: SelectedArticle,
    revision: ArticleRevision,
    input: NewAssistantRequest,
    controller: AbortController,
    parallelReview: boolean
) {
    const streamedId = `streaming-${crypto.randomUUID()}`;

    await options.client.streamAssistantRequest(
        article.id,
        input,
        (event) => {
            const shouldHandleEventOutsideParallelReviewStream = !parallelReview || event.type !== ASSISTANT_EVENT.TEXT_DELTA;
            if (shouldHandleEventOutsideParallelReviewStream)
                options.handleAssistantEvent(event, article.id, revision.id, streamedId);
        },
        controller.signal
    );
}


async function validateRequestSelection(
    creatorRequest: boolean,
    selection: AssistantRequestActionsOptions["selection"],
    articleId: string,
    content: string,
): Promise<Result<AssistantRequestActionsOptions["selection"], { code: "assistant_selection_invalid" }>> {
    if (!selection)
        return success(undefined);

    if (creatorRequest || selection.invalidated || selection.articleId !== articleId || !isUsableSelectionRange(content, selection) ||
        selection.fingerprint !== await fingerprintArticleContent(content))
        return failure({ code: "assistant_selection_invalid" });

    return success(selection);
}


async function performRetryAssistantRequest(options: AssistantRequestActionsOptions & { article: SelectedArticle; retryOfRequestId: string }) {
    const { article } = options;
    clearRetryFeedback(options.store, article.id);
    options.store.status.setStateByArticle((states) => ({ ...states, [article.id]: "streaming" }));
    const controller = new AbortController();
    options.store.execution.controllers.current.set(article.id, controller);
    clearAssistantRequestFeedback(options.store, article.id);
    const streamedId = `streaming-${crypto.randomUUID()}`;

    await options.client.streamAssistantRequest(
        article.id,
        {
            kind: "retry",
            requestId: crypto.randomUUID(),
            retryOfRequestId: options.retryOfRequestId,
            interfaceLocale: options.intl.locale,
        },
        (event) => options.handleAssistantEvent(event, article.id, article.currentRevisionId, streamedId),
        controller.signal
    );
}


function appendPendingMessage(
    { store, articleId, requestId, authorMessage, explicitSkillId, skillOffset, targetLanguage, selection }: {
        store: AssistantRequestStore;
        articleId: string;
        requestId: string;
        authorMessage: string;
        explicitSkillId: string | undefined;
        skillOffset: number | undefined;
        selection: AssistantSelectionScope | undefined;
        targetLanguage: string | undefined;
    }
) {
    const timestamp = new Date().toISOString();
    store.conversation.setMessagesByArticle(
        (messages) => ({
            ...messages,
            [articleId]: [
                ...(messages[articleId] ?? []),
                {
                    id: `pending-${requestId}`,
                    articleId,
                    requestId,
                    role: "author",
                    kind: "message",
                    status: "completed",
                    content: authorMessage,
                    ...(explicitSkillId ? { skillId: explicitSkillId } : {}),
                    ...(skillOffset === undefined ? {} : { skillOffset }),
                    ...(selection ? { selectionText: selection.preview } : {}),
                    ...(targetLanguage ? { targetLanguage: getProviderLanguageName(targetLanguage) } : {}),
                    createdAt: timestamp,
                    updatedAt: timestamp,
                }
            ],
        })
    );
}


function trackTranslationRequest(
    {
        store,
        articleId,
        targetLanguage,
        authorMessage,
    }: {
        store: AssistantRequestStore;
        articleId: string;
        targetLanguage?: string | readonly string[];
        authorMessage: string;
    }
) {
    if (!targetLanguage)
        return;

    const languages = typeof targetLanguage === "string" ? [targetLanguage] : requestedTranslationLanguages(authorMessage, targetLanguage ?? []);
    store.conversation.setTranslationLanguagesByArticle((current) => ({ ...current, [articleId]: languages }));
}


async function requestAssistant(
    options: AssistantRequestActionsOptions & {
        authorMessage: string;
        explicitSkillId?: string;
        targetLanguage?: string | readonly string[];
        skillOffset?: number;
    },
): Promise<void> {
    const { workspace, targetLanguage, authorMessage, explicitSkillId, skillOffset } = options;
    const article = workspace.selectedArticle;
    if (!article || options.store.execution.controllers.current.has(article.id))
        return;

    const controller = new AbortController();
    options.store.execution.controllers.current.set(article.id, controller);
    options.store.status.setStateByArticle((states) => ({ ...states, [article.id]: "streaming" }));
    trackTranslationRequest({ ...options, articleId: article.id });
    const perform = async () => {
        if (targetLanguage && typeof targetLanguage !== "string") {
            const revision = await workspace.save(article.id) ?? article.currentRevision;
            await runTranslationBatch(
                requestedTranslationLanguages(authorMessage, targetLanguage),
                controller.signal,
                (language) =>
                    performNewAssistantRequest({ options, article, authorMessage, explicitSkillId, targetLanguage: language, skillOffset, batch: { revision, controller } })
            );
            return;
        }

        await performNewAssistantRequest({ options, article, authorMessage, explicitSkillId, targetLanguage, skillOffset });
    };
    try {
        await runRequest({ ...options, articleId: article.id, perform });
    } finally {
        removeArticleValue(options.store.conversation.setTranslationLanguagesByArticle, article.id);
        if (options.store.execution.controllers.current.get(article.id) === controller)
            options.store.execution.controllers.current.delete(article.id);
    }
}


async function retryAssistant(options: AssistantRequestActionsOptions & { retryOfRequestId: string }): Promise<void> {
    const article = options.workspace.selectedArticle;
    if (!article || options.store.execution.controllers.current.has(article.id))
        return;

    const original = options.store.conversation.messagesByArticle[article.id]?.find(
        (message) => message.role === "author" && message.requestId === options.retryOfRequestId
    );
    trackTranslationRequest({ store: options.store, articleId: article.id, targetLanguage: original?.targetLanguage, authorMessage: original?.content ?? "" });
    const perform = () => performRetryAssistantRequest({ ...options, article });

    try {
        await runRequest({ ...options, articleId: article.id, perform });
    } finally {
        removeArticleValue(options.store.conversation.setTranslationLanguagesByArticle, article.id);
        options.store.execution.controllers.current.delete(article.id);
    }
}


export function useAssistantRequestActions(options: AssistantRequestActionsOptions) {
    const request = useCallback((authorMessage: string, explicitSkillId?: string, targetLanguage?: string | readonly string[], skillOffset?: number, wholeArticle = false) => requestAssistant({ ...options, selection: wholeArticle ? undefined : options.selection, authorMessage, explicitSkillId, targetLanguage, skillOffset }), [options]);
    const retry = useCallback((retryOfRequestId: string) => retryAssistant({ ...options, retryOfRequestId }), [options]);
    return { request, retry };
}


function createNewRequestInput(
    input: Pick<NewAssistantRequest, "requestId" | "authorMessage" | "explicitSkillId" | "skillOffset">,
    interfaceLocale: string,
    revision: ArticleRevision,
    selection: AssistantSelectionScope | undefined,
    targetLanguage: string | undefined,
): NewAssistantRequest {
    const { requestId, authorMessage, explicitSkillId, skillOffset } = input;
    return {
        kind: "new",
        requestId,
        authorMessage,
        interfaceLocale,
        scope: selection
            ? { kind: "selection", baseRevisionId: revision.id, startOffset: selection.startOffset, endOffset: selection.endOffset }
            : { kind: "article", baseRevisionId: revision.id },
        ...(explicitSkillId ? { explicitSkillId } : {}),
        ...(skillOffset === undefined ? {} : { skillOffset }),
        ...(targetLanguage ? { targetLanguage: getProviderLanguageName(targetLanguage) } : {}),
    };
}
