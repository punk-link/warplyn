import { APPLICATION_ERROR, ApplicationClientError } from "@skladno/shared";
import { getErrorMessageId } from "../../../../i18n/errors.js";
import type { AssistantRequestActionsOptions } from "./assistant-request-actions-options.js";
import type { AssistantRequestStore, AssistantStateSetter } from "./use-assistant-request-store.js";


function isAiConnectionUnavailable(error: unknown): boolean {
    return (
        error instanceof ApplicationClientError &&
        (error.code === APPLICATION_ERROR.ACTIVE_CONNECTION_REQUIRED ||
            error.code === APPLICATION_ERROR.AI_CONNECTION_NOT_FOUND ||
            error.code === APPLICATION_ERROR.EDITORIAL_CONFIGURATION_MISSING)
    );
}


export function removeArticleValue<T>(setValue: AssistantStateSetter<Record<string, T>>, articleId: string) {
    setValue(
        (current) => {
            const next = { ...current };
            delete next[articleId];
            return next;
        }
    );
}


export function clearAssistantRequestFeedback(store: AssistantRequestStore, articleId: string) {
    removeArticleValue(store.status.setMessageByArticle, articleId);
    removeArticleValue(store.status.setErrorDetailsByArticle, articleId);
    removeArticleValue(store.status.setAiConnectionUnavailableByArticle, articleId);
    removeArticleValue(store.streaming.setActivityByArticle, articleId);
}


export function clearRetryFeedback(store: AssistantRequestStore, articleId: string) {
    removeArticleValue(store.streaming.setActivityByArticle, articleId);
    store.status.setMessageByArticle((messages) => ({ ...messages, [articleId]: "" }));
    removeArticleValue(store.status.setErrorDetailsByArticle, articleId);
    removeArticleValue(store.status.setAiConnectionUnavailableByArticle, articleId);
}


async function finishRequest(
    {
        articleId,
        store,
        reload,
        clearStream,
    }: Pick<AssistantRequestActionsOptions, "store" | "reload" | "clearStream"> & { articleId: string }
) {
    await reload(articleId);
    clearStream(articleId);
    store.status.setStateByArticle((states) => ({ ...states, [articleId]: "idle" }));
}


async function recoverRequest(
    {
        articleId,
        error,
        intl,
        store,
        reload,
        clearStream,
    }: Pick<AssistantRequestActionsOptions, "intl" | "store" | "reload" | "clearStream"> & {
        articleId: string;
        error: unknown;
    }
) {
    if (error instanceof DOMException && error.name === "AbortError") {
        await reload(articleId).catch(() => undefined);
        clearStream(articleId);
        store.status.setStateByArticle((states) => ({ ...states, [articleId]: "idle" }));

        return;
    }

    store.status.setStateByArticle((states) => ({ ...states, [articleId]: "error" }));
    store.status.setMessageByArticle(
        (messages) => ({
            ...messages,
            [articleId]: intl.formatMessage({ id: "assistant.requestStartFailed" }),
        })
    );
    store.status.setErrorDetailsByArticle(
        (details) => ({
            ...details,
            [articleId]:
            error instanceof ApplicationClientError
                ? intl.formatMessage({ id: getErrorMessageId(error.code) }, error.parameters)
                : intl.formatMessage({ id: "errors.editorialRequestFailed" }),
        })
    );

    store.status.setAiConnectionUnavailableByArticle(
        (connections) => ({
            ...connections,
            [articleId]: isAiConnectionUnavailable(error),
        })
    );
    await reload(articleId).catch(() => undefined);
    clearStream(articleId);
}


export async function runRequest(
    {
        articleId,
        perform,
        ...options
    }: AssistantRequestActionsOptions & { articleId: string; perform: () => Promise<void> }
) {
    try {
        await perform();
        await finishRequest({ articleId, ...options });
    } catch (error) {
        await recoverRequest({ articleId, error, ...options });
    }
}
