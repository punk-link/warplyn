import {
    ApplicationClientError,
    ArticleDraftConflictError,
    ArticleRevisionConflictError,
    ELECTRON_APPLICATION_METHOD,
    ELECTRON_IPC_CHANNEL,
    isAssistantEvent,
    type EditorialWorkspaceClient,
    type ElectronApplicationArguments,
    type ElectronApplicationMethod,
    type ElectronApplicationResult,
    type ElectronInvokeRequest,
    type ElectronInvokeResult,
    type ElectronIpcError,
    type ElectronStreamEvent,
} from "@skladno/shared";
import type { ElectronContextBridge } from "./ports/electron-context-bridge.js";
import type { ElectronIpcRenderer } from "./ports/electron-ipc-renderer.js";
import { createSettingsClient } from "./preload/create-settings-client.js";
import { createAssistantClient } from "./preload/create-assistant-client.js";
import { createArticleClient } from "./preload/create-article-client.js";
import { createEditorialClient } from "./preload/create-editorial-client.js";
import type { ElectronStreamSubscription } from "./preload/contracts/electron-stream-subscription.js";
import type { ElectronApplicationStream } from "./preload/ports/electron-application-stream.js";


function createClientError(error: ElectronIpcError): Error {
    if (error.code === "revision_conflict" && error.article)
        return new ArticleRevisionConflictError(error.article);

    if (error.code === "draft_conflict" && error.article)
        return new ArticleDraftConflictError(error.article, error.draft);

    return new ApplicationClientError(error.code, error.parameters, error.status);
}


function createAbortError(): Error {
    return new DOMException("The Electron application request was aborted.", "AbortError");
}


function deliverStreamEvent(subscription: ElectronStreamSubscription, payload: ElectronStreamEvent): boolean {
    if (subscription.kind === "assistant" && payload.kind === "assistant") {
        if (!isAssistantEvent(payload.event))
            return false;

        subscription.onEvent(payload.event);
        return true;
    }

    if (subscription.kind === "editorial" && payload.kind === "editorial") {
        subscription.onEvent(payload.event);
        return true;
    }

    return false;
}


function createStream(
    ipcRenderer: ElectronIpcRenderer,
    subscription: ElectronStreamSubscription,
    signal?: AbortSignal,
): Promise<void> {
    if (signal?.aborted)
        return Promise.reject(createAbortError());

    return new Promise<void>(
        (resolve, reject) => {
            let settled = false;
            const listener = (_event: unknown, payload: ElectronStreamEvent) => {
                if (payload.streamId !== subscription.request.streamId || payload.kind !== subscription.kind)
                    return;

                if (!deliverStreamEvent(subscription, payload))
                    return;

                if (payload.event.type === "error") {
                    const parameters = "parameters" in payload.event ? payload.event.parameters : undefined;
                    settle(
                        createClientError(
                            {
                                code: payload.event.errorCode,
                                status: 500,
                                ...(parameters ? { parameters } : {}),
                            }
                        ),
                    );

                    return;
                }

                if (payload.event.type === "completed")
                    settle();
            };
            const cleanup = () => {
                ipcRenderer.removeListener(ELECTRON_IPC_CHANNEL.streamEvent, listener);
                signal?.removeEventListener("abort", abort);
            };
            const settle = (error?: Error) => {
                if (settled)
                    return;

                settled = true;
                cleanup();
                if (error)
                    reject(error);
                else
                    resolve();
            };
            const abort = () => {
                if (settled)
                    return;

                settled = true;
                ipcRenderer.send(ELECTRON_IPC_CHANNEL.cancel, { streamId: subscription.request.streamId });
                cleanup();
                reject(createAbortError());
            };

            ipcRenderer.on(ELECTRON_IPC_CHANNEL.streamEvent, listener);
            signal?.addEventListener("abort", abort, { once: true });
            ipcRenderer.send(ELECTRON_IPC_CHANNEL.stream, subscription.request);
        }
    );
}


export function createElectronApplicationClient(
    ipcRenderer: ElectronIpcRenderer,
    createStreamId = () => crypto.randomUUID(),
): EditorialWorkspaceClient {
    async function invoke<Method extends ElectronApplicationMethod>(
        method: Method,
        ...args: ElectronApplicationArguments<Method>
    ): Promise<ElectronApplicationResult<Method>> {
        const response = (await ipcRenderer.invoke(
            ELECTRON_IPC_CHANNEL.invoke,
            {
                method,
                args,
            } as ElectronInvokeRequest
        )) as ElectronInvokeResult<Method>;
        if (!response.ok)
            throw createClientError(response.error);

        return response.value;
    }


    const stream: ElectronApplicationStream = (subscription, signal) => createStream(ipcRenderer, subscription, signal);

    return {
        ...createSettingsClient(invoke),
        ...createArticleClient(invoke),
        ...createAssistantClient(invoke, stream, createStreamId),
        ...createEditorialClient(invoke, stream, createStreamId),
        getHealth: () => invoke(ELECTRON_APPLICATION_METHOD.getHealth),
        getPublishingSettings: () => invoke(ELECTRON_APPLICATION_METHOD.getPublishingSettings),
        setPublishingSettings: (settings) => invoke(ELECTRON_APPLICATION_METHOD.setPublishingSettings, settings),
    };
}


export function exposeElectronApplicationClient(
    ipcRenderer: ElectronIpcRenderer,
    contextBridge: ElectronContextBridge,
    name = "skladno",
): void {
    const client = createElectronApplicationClient(ipcRenderer);
    contextBridge.exposeInMainWorld(
        name,
        {
            ...client,
            streamAssistantRequest: (streamId, articleId, input, onEvent) =>
                createStream(
                    ipcRenderer,
                    {
                        kind: "assistant",
                        request: { streamId, kind: "assistant", articleId, input },
                        onEvent,
                    }
                ),
            streamEditorial: (streamId, articleId, input, onEvent) =>
                createStream(
                    ipcRenderer,
                    {
                        kind: "editorial",
                        request: { streamId, kind: "editorial", articleId, input },
                        onEvent,
                    }
                ),
            cancelStream: (streamId) => ipcRenderer.send(ELECTRON_IPC_CHANNEL.cancel, { streamId }),
        }
    );
}


export type { ElectronContextBridge } from "./ports/electron-context-bridge.js";

export type { ElectronIpcRenderer } from "./ports/electron-ipc-renderer.js";
