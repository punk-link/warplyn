import type { IncomingMessage, ServerResponse } from "node:http";
import { APPLICATION_ERROR, EDITORIAL_ERROR_CATEGORY, EDITORIAL_OPERATION, HTTP_STATUS, type ApplicationErrorCode, type EditorialEvent, type EditorialOperation } from "@skladno/shared";

import { EditorialService } from "../../application/editorial/services/editorial-service.js";
import type { EditorialServiceRequest } from "../../application/editorial/requests/editorial-service-request.js";
import { ApplicationServiceError } from "../../application/errors/application-service-error.js";
import { EDITORIAL_ENGINE_EVENT } from "../../application/editorial/engine/events/editorial-engine-events.js";
import { mapEditorialFailure } from "../../application/editorial/streaming/editorial-failure-mapping.js";
import { isEditorialOperation } from "../../application/editorial/prompts/workflow-prompt.js";
import { parseObject, readJson, parseString } from "../transport/json.js";
import type { ApplicationSettingsService } from "../../application/settings/services/application-settings-service.js";
import type { EditorialEngineEvent } from "../../application/editorial/engine/events/editorial-engine-event.js";
import { getRequestTimeoutMs } from "../../application/request-timeout.js";
import { streamWithRequestDeadline } from "../../application/requests/stream-with-request-deadline.js";


function createEditorialErrorEvent(requestId: string, code: Extract<EditorialEvent, { type: "error" }>["code"], errorCode: ApplicationErrorCode, retryable: boolean): EditorialEvent {
    return { type: "error", requestId, code, errorCode, retryable };
}


function writeEditorialEvent(response: ServerResponse, event: EditorialEvent): void {
    response.write(`event: editorial\ndata: ${JSON.stringify(event)}\n\n`);
}


async function readEditorialRequest(request: IncomingMessage, articleId: string): Promise<EditorialServiceRequest> {
    const body = parseObject(await readJson(request));
    const operation = parseString(body.operation, "operation");
    validateEditorialReviewMode(body.reviewMode, operation);
    const selection = parseCorrectionSelection(body.correctionSelection);

    return createEditorialServiceRequest(body, articleId, operation as EditorialOperation, selection);
}


function validateEditorialReviewMode(reviewMode: unknown, operation: string): void {
    if (reviewMode !== undefined && (reviewMode !== "typography" || operation !== EDITORIAL_OPERATION.STYLE_REVIEW))
        throw new ApplicationServiceError(APPLICATION_ERROR.INVALID_REQUEST, HTTP_STATUS.BAD_REQUEST);
}


function parseCorrectionSelection(value: unknown): { expectedRevisionId: string; occurrenceIds: string[] } | undefined {
    if (value === undefined)
        return undefined;

    const selection = parseObject(value);
    if (!Array.isArray(selection.occurrenceIds) || selection.occurrenceIds.some((id: unknown) => typeof id !== "string"))
        throw new ApplicationServiceError(APPLICATION_ERROR.INVALID_REQUEST, HTTP_STATUS.BAD_REQUEST);

    return {
        expectedRevisionId: parseString(selection.expectedRevisionId, "expectedRevisionId"),
        occurrenceIds: selection.occurrenceIds as string[],
    };
}


function createEditorialServiceRequest(
    body: Record<string, unknown>,
    articleId: string,
    operation: EditorialOperation,
    selection: { expectedRevisionId: string; occurrenceIds: string[] } | undefined,
): EditorialServiceRequest {
    return {
        requestId: parseString(body.requestId, "requestId"),
        articleContext: {
            articleId,
            ...(body.targetLanguage === undefined ? {} : { targetLanguage: parseString(body.targetLanguage, "targetLanguage") }),
        },
        editorial: {
            operation: operation as EditorialOperation,
            authorContext: body.authorContext === undefined ? "" : parseString(body.authorContext, "authorContext"),
            ...(body.reviewMode === "typography" ? { reviewMode: "typography" as const } : {}),
        },
        ...(selection ? {
            factChecking: {
                correctionSelection: selection,
            },
        } : {}),
    };
}


function openEditorialStream(request: IncomingMessage, response: ServerResponse): AbortController {
    response.writeHead(HTTP_STATUS.OK, { "cache-control": "no-cache, no-transform", connection: "keep-alive", "content-type": "text/event-stream; charset=utf-8" });
    const controller = new AbortController();
    request.once("aborted", () => controller.abort());
    response.once("close", () => controller.abort());

    return controller;
}


function rejectUnsupportedOperation(response: ServerResponse, request: EditorialServiceRequest): boolean {
    if (isEditorialOperation(request.editorial.operation))
        return false;

    writeEditorialEvent(response, createEditorialErrorEvent(request.requestId, EDITORIAL_ERROR_CATEGORY.PROVIDER, APPLICATION_ERROR.EDITORIAL_OPERATION_UNSUPPORTED, false));
    response.end();

    return true;
}


function rejectMissingTargetLanguage(response: ServerResponse, request: EditorialServiceRequest): boolean {
    if (request.editorial.operation !== EDITORIAL_OPERATION.TRANSLATION || request.articleContext.targetLanguage?.trim())
        return false;

    writeEditorialEvent(response, createEditorialErrorEvent(request.requestId, EDITORIAL_ERROR_CATEGORY.INVALID_OUTPUT, APPLICATION_ERROR.TARGET_LANGUAGE_REQUIRED, false));
    response.end();

    return true;
}


async function streamEditorialEvents(
    response: ServerResponse,
    editorial: EditorialService,
    request: EditorialServiceRequest,
    controller: AbortController,
    timeoutMs: number | undefined
): Promise<void> {
    try {
        const editorialStream = streamWithRequestDeadline((signal) => editorial.stream(request, signal), controller.signal, timeoutMs);
        const completed = await writeEditorialStream(response, editorialStream, request);

        if (!completed && !controller.signal.aborted) {
            const editorialError = createEditorialErrorEvent(request.requestId, EDITORIAL_ERROR_CATEGORY.MALFORMED_STREAM, APPLICATION_ERROR.EDITORIAL_STREAM_INCOMPLETE, true);
            writeEditorialEvent(response, editorialError);
        }
    } catch (error) {
        if (!controller.signal.aborted) {
            const failure = mapEditorialFailure(error);
            writeEditorialEvent(response, createEditorialErrorEvent(request.requestId, failure.code, failure.errorCode, true));
        }
    }
}


async function writeEditorialStream(
    response: ServerResponse,
    stream: AsyncIterable<Exclude<EditorialEngineEvent, { type: typeof EDITORIAL_ENGINE_EVENT.FACT_CHECK_PROGRESS }>>,
    request: EditorialServiceRequest
): Promise<boolean> {
    let completed = false;
    for await (const event of stream) {
        if (event.type === EDITORIAL_ENGINE_EVENT.COMPLETED)
            completed = true;
        else if (request.editorial.operation === EDITORIAL_OPERATION.STYLE_REVIEW && event.type === EDITORIAL_ENGINE_EVENT.TEXT_DELTA)
            continue;

        writeEditorialEvent(response, { ...event, requestId: request.requestId });
    }

    return completed;
}


export async function handleEditorialRoute(
    request: IncomingMessage,
    response: ServerResponse,
    articleId: string,
    editorial: EditorialService,
    settings: ApplicationSettingsService
): Promise<void> {
    const editorialRequest = await readEditorialRequest(request, articleId);
    const timeoutMs = getRequestTimeoutMs((await settings.getSnapshot()).general.assistantRequestTimeoutMinutes);

    const controller = openEditorialStream(request, response);
    if (rejectUnsupportedOperation(response, editorialRequest) || rejectMissingTargetLanguage(response, editorialRequest))
        return;

    await streamEditorialEvents(response, editorial, editorialRequest, controller, timeoutMs);
    response.end();
}
