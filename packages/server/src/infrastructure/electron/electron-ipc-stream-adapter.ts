import {
    APPLICATION_ERROR, EDITORIAL_ERROR_CATEGORY, EDITORIAL_OPERATION, ELECTRON_IPC_CHANNEL,
    type ElectronStreamEvent, type ElectronStreamRequest,
} from "@skladno/shared";

import type { ApplicationServices } from "../../application/application-services.js";
import { getAssistantRequestErrorCode } from "../../application/assistant/requests/preparation/errors/assistant-request-error-code.js";
import { getRequestTimeoutMs } from "../../application/request-timeout.js";
import { streamWithRequestDeadline } from "../../application/requests/stream-with-request-deadline.js";
import type { EditorialService } from "../../application/editorial/services/editorial-service.js";
import type { EditorialServiceRequest } from "../../application/editorial/requests/editorial-service-request.js";
import type { EditorialEngineEvent } from "../../application/editorial/engine/events/editorial-engine-event.js";
import { EDITORIAL_ENGINE_EVENT } from "../../application/editorial/engine/events/editorial-engine-events.js";
import { mapEditorialFailure } from "../../application/editorial/streaming/editorial-failure-mapping.js";
import { isEditorialOperation } from "../../application/editorial/prompts/workflow-prompt.js";
import type { ElectronIpcMain, ElectronIpcMainEvent } from "./electron-ipc-types.js";


type EditorialStreamRequest = Extract<ElectronStreamRequest, { kind: "editorial" }>;


function isRecord(value: unknown): value is Record<string, unknown> {
    return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}


function isValidAssistantScope(value: unknown): boolean {
    if (!isRecord(value) || typeof value.baseRevisionId !== "string")
        return false;

    if (value.kind === "selection" && (typeof value.startOffset !== "number" || typeof value.endOffset !== "number"))
        return false;

    return value.kind === "article" || value.kind === "selection";
}


function hasValidOptionalAssistantFields(value: Record<string, unknown>): boolean {
    return (value.explicitSkillId === undefined || typeof value.explicitSkillId === "string" && Boolean(value.explicitSkillId)) &&
        (value.skillOffset === undefined || typeof value.skillOffset === "number") &&
        (value.targetLanguage === undefined || typeof value.targetLanguage === "string") &&
        (value.retryOfRequestId === undefined || typeof value.retryOfRequestId === "string");
}


function isValidAssistantRequest(value: unknown): value is Extract<ElectronStreamRequest, { kind: "assistant" }>["input"] {
    if (!isRecord(value) || typeof value.requestId !== "string" || !value.requestId)
        return false;

    if (value.kind === "retry")
        return typeof value.retryOfRequestId === "string" && Boolean(value.retryOfRequestId);

    if ((value.kind !== undefined && value.kind !== "new") || typeof value.authorMessage !== "string" || !isValidAssistantScope(value.scope))
        return false;

    return hasValidOptionalAssistantFields(value);
}


function isValidEditorialRequest(value: unknown): value is Extract<ElectronStreamRequest, { kind: "editorial" }>["input"] {
    return isRecord(value) &&
        typeof value.requestId === "string" &&
        typeof value.operation === "string" &&
        isEditorialOperation(value.operation) &&
        (value.reviewMode === undefined || value.reviewMode === "typography" && value.operation === EDITORIAL_OPERATION.STYLE_REVIEW) &&
        (value.authorContext === undefined || typeof value.authorContext === "string") &&
        (value.targetLanguage === undefined || typeof value.targetLanguage === "string") &&
        (value.correctionSelection === undefined || isRecord(value.correctionSelection) &&
            typeof value.correctionSelection.expectedRevisionId === "string" &&
            Array.isArray(value.correctionSelection.occurrenceIds) &&
            value.correctionSelection.occurrenceIds.every((id: unknown) => typeof id === "string"));
}


function isValidStreamRequest(value: unknown): value is ElectronStreamRequest {
    if (!isRecord(value) || typeof value.streamId !== "string" || !value.streamId || typeof value.articleId !== "string")
        return false;

    if (value.kind === "assistant")
        return isValidAssistantRequest(value.input);

    if (value.kind === "editorial")
        return isValidEditorialRequest(value.input);

    return false;
}


function send(event: ElectronIpcMainEvent, value: ElectronStreamEvent): void {
    event.sender.send(ELECTRON_IPC_CHANNEL.streamEvent, value);
}


async function streamAssistant(event: ElectronIpcMainEvent, request: Extract<ElectronStreamRequest, { kind: "assistant" }>, services: ApplicationServices, controller: AbortController): Promise<void> {
    const input = request.input;
    try {
        const prepared = services.assistant.prepare({ ...input, articleId: request.articleId });
        for await (const item of services.assistant.stream(prepared, controller.signal))
            send(event, { streamId: request.streamId, kind: "assistant", event: item });
    } catch (error) {
        if (!controller.signal.aborted)
            send(
                event,
                {
                    streamId: request.streamId,
                    kind: "assistant",
                    event: {
                        type: "error",
                        requestId: input.requestId,
                        errorCode: getAssistantRequestErrorCode(error),
                        retryable: true,
                    },
                }
            );
    }
}


function rejectEditorialRequest(event: ElectronIpcMainEvent, request: Extract<ElectronStreamRequest, { kind: "editorial" }>): boolean {
    const { input } = request;
    let errorCode: typeof APPLICATION_ERROR.EDITORIAL_OPERATION_UNSUPPORTED | typeof APPLICATION_ERROR.TARGET_LANGUAGE_REQUIRED | undefined;
    if (!isEditorialOperation(input.operation))
        errorCode = APPLICATION_ERROR.EDITORIAL_OPERATION_UNSUPPORTED;
    else if (input.operation === EDITORIAL_OPERATION.TRANSLATION && !input.targetLanguage?.trim())
        errorCode = APPLICATION_ERROR.TARGET_LANGUAGE_REQUIRED;

    if (!errorCode)
        return false;

    send(
        event,
        {
            streamId: request.streamId,
            kind: "editorial",
            event: { type: "error", requestId: input.requestId, code: EDITORIAL_ERROR_CATEGORY.CONFIGURATION, errorCode, retryable: false },
        }
    );

    return true;
}


function reportIncompleteEditorialStream(event: ElectronIpcMainEvent, request: EditorialStreamRequest, completed: boolean, signal: AbortSignal): void {
    if (completed || signal.aborted)
        return;

    send(
        event,
        {
            streamId: request.streamId,
            kind: "editorial",
            event: {
                type: "error",
                requestId: request.input.requestId,
                code: EDITORIAL_ERROR_CATEGORY.MALFORMED_STREAM,
                errorCode: APPLICATION_ERROR.EDITORIAL_STREAM_INCOMPLETE,
                retryable: true,
            },
        }
    );
}


function reportEditorialStreamFailure(event: ElectronIpcMainEvent, request: EditorialStreamRequest, signal: AbortSignal, error: unknown): void {
    if (signal.aborted)
        return;

    const failure = mapEditorialFailure(error);
    send(
        event,
        {
            streamId: request.streamId,
            kind: "editorial",
            event: { type: "error", requestId: request.input.requestId, code: failure.code, errorCode: failure.errorCode, retryable: true },
        }
    );
}


async function streamEditorial(
    event: ElectronIpcMainEvent,
    request: EditorialStreamRequest,
    services: ApplicationServices,
    editorial: EditorialService,
    controller: AbortController,
): Promise<void> {
    if (rejectEditorialRequest(event, request))
        return;

    const input = request.input;

    const serviceRequest: EditorialServiceRequest = {
        requestId: input.requestId,
        articleContext: {
            articleId: request.articleId,
            ...(input.targetLanguage ? { targetLanguage: input.targetLanguage } : {}),
        },
        editorial: {
            operation: input.operation,
            authorContext: input.authorContext ?? "",
            ...(input.reviewMode ? { reviewMode: input.reviewMode } : {}),
        },
        ...(input.correctionSelection ? { factChecking: { correctionSelection: input.correctionSelection } } : {}),
    };
    try {
        const timeoutMs = getRequestTimeoutMs((await services.settings.getSnapshot()).general.assistantRequestTimeoutMinutes);
        const stream = streamWithRequestDeadline((signal) => editorial.stream(serviceRequest, signal), controller.signal, timeoutMs);
        const completed = await relayEditorialStream(event, request.streamId, serviceRequest, stream);
        reportIncompleteEditorialStream(event, request, completed, controller.signal);
    } catch (error) {
        reportEditorialStreamFailure(event, request, controller.signal, error);
    }
}


async function relayEditorialStream(
    event: ElectronIpcMainEvent,
    streamId: string,
    request: EditorialServiceRequest,
    stream: AsyncIterable<Exclude<EditorialEngineEvent, { type: typeof EDITORIAL_ENGINE_EVENT.FACT_CHECK_PROGRESS }>>
): Promise<boolean> {
    let completed = false;
    for await (const item of stream) {
        if (item.type === EDITORIAL_ENGINE_EVENT.COMPLETED)
            completed = true;
        else if (request.editorial.operation === EDITORIAL_OPERATION.STYLE_REVIEW && item.type === EDITORIAL_ENGINE_EVENT.TEXT_DELTA)
            continue;

        send(event, { streamId, kind: "editorial", event: { ...item, requestId: request.requestId } });
    }

    return completed;
}


export function registerElectronStreamAdapters(ipcMain: ElectronIpcMain, services: ApplicationServices, editorial: EditorialService, controllers: Map<string, AbortController>): void {
    ipcMain.on(
        ELECTRON_IPC_CHANNEL.cancel,
        (_event, payload) => {
            if (isRecord(payload) && typeof payload.streamId === "string")
                controllers.get(payload.streamId)?.abort();
        }
    );
    ipcMain.on(
        ELECTRON_IPC_CHANNEL.stream,
        (event, payload) => {
            if (!isValidStreamRequest(payload))
                return;

            const controller = new AbortController();
            controllers.set(payload.streamId, controller);
            const stream = payload.kind === "assistant"
                ? streamAssistant(event, payload, services, controller)
                : streamEditorial(event, payload, services, editorial, controller);
            void stream
                .finally(() => controllers.delete(payload.streamId));
        }
    );
}
