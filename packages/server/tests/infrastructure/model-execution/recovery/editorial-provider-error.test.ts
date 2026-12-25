import assert from "node:assert/strict";
import test from "node:test";
import { APICallError, RetryError, TypeValidationError } from "ai";
import { APPLICATION_ERROR, HTTP_STATUS } from "@skladno/shared";

import { ApplicationServiceError } from "../../../../src/application/errors/application-service-error.js";
import { MODEL_EXECUTION_ERROR } from "../../../../src/application/model-execution/errors/model-execution-errors.js";
import { classifyModelFailure } from "../../../../src/infrastructure/model-execution/recovery/model-failure-classifier.js";
import { createProviderError } from "../../../../src/infrastructure/model-execution/recovery/model-provider-error.js";


// Product scenarios: editorial-workflows.assistant-stream-failure-safe, cross-cutting.private-diagnostics
const privateProviderPayloadPattern = /secret credential sentinel|private article sentinel|provider\.invalid/;
const privateUnknownErrorPattern = /private provider response sentinel/;


function apiError(statusCode: number, code?: string, message = "provider sentinel message"): APICallError {
    const data = code ? { error: { code, message } } : undefined;
    return new APICallError(
        {
            message,
            url: "https://provider.invalid/v1/responses",
            requestBodyValues: { prompt: "private article sentinel" },
            statusCode,
            responseBody: data ? JSON.stringify(data) : undefined,
            data,
        }
    );
}


test(
    "classifies provider statuses and known provider codes without retaining their messages",
    () => {
        const error = apiError(429, "rate_limit_exceeded", "secret credential sentinel");

        assert.deepEqual(classifyModelFailure(error), { category: "network", status: 429 });
        const safeError = createProviderError(error, false);
        assert.equal(safeError.code, MODEL_EXECUTION_ERROR.NETWORK);
        assert.equal(safeError.message, MODEL_EXECUTION_ERROR.NETWORK);
        assert.doesNotMatch(JSON.stringify(safeError), privateProviderPayloadPattern);
    }
);


test(
    "unwraps SDK retry wrappers to classify status and provider codes",
    () => {
        const retry = new RetryError(
            {
                message: "provider wrapper sentinel",
                reason: "maxRetriesExceeded",
                errors: [apiError(503, "server_error", "nested payload sentinel")],
            }
        );

        assert.deepEqual(classifyModelFailure(retry), { category: "network", status: 503 });
    }
);


test(
    "only a scoped continuation signal classifies a not-found response as expired",
    () => {
        const expired = apiError(404, "previous_response_not_found");
        const unrelated = apiError(404, "model_not_found", "previous response was not found");
        const vague = apiError(404, undefined, "requested resource not found");

        assert.deepEqual(classifyModelFailure(expired, { hadPreviousResponseId: true }), { category: "session_expired", status: 404 });
        assert.deepEqual(classifyModelFailure(expired), { category: "provider", status: 404 });
        assert.deepEqual(classifyModelFailure(unrelated, { hadPreviousResponseId: true }), { category: "provider", status: 404 });
        assert.deepEqual(classifyModelFailure(vague, { hadPreviousResponseId: true }), { category: "provider", status: 404 });
    }
);


test(
    "continuation messages must identify a missing response and use a compatible status",
    () => {
        const modelNotFound = apiError(404, undefined, "Model not found while processing previous_response_id");
        const invalidApiKey = apiError(401, undefined, "Invalid API key for continuation");
        const missingContinuation = apiError(404, undefined, "The previous response was not found");
        const conflictingCode = apiError(401, "previous_response_not_found");

        assert.deepEqual(classifyModelFailure(modelNotFound, { hadPreviousResponseId: true }), { category: "provider", status: 404 });
        assert.deepEqual(classifyModelFailure(invalidApiKey, { hadPreviousResponseId: true }), { category: "provider", status: 401 });
        assert.deepEqual(classifyModelFailure(missingContinuation, { hadPreviousResponseId: true }), { category: "session_expired", status: 404 });
        assert.deepEqual(classifyModelFailure(conflictingCode, { hadPreviousResponseId: true }), { category: "provider", status: 401 });
        assert.equal(createProviderError(missingContinuation, true).code, MODEL_EXECUTION_ERROR.SESSION_EXPIRED);
    }
);


test(
    "classifies invalid SDK output, abort reasons, timeouts, and unknown failures",
    () => {
        const invalidOutput = new TypeValidationError({ value: "private output sentinel", cause: new Error("private prompt sentinel") });
        const aborted = new RetryError({ message: "request stopped", reason: "abort", errors: [] });
        const timedOut = Object.assign(new Error("deadline sentinel"), { name: "TimeoutError" });
        const unknown = new Error("private provider response sentinel");

        assert.deepEqual(classifyModelFailure(invalidOutput), { category: "invalid_output" });
        assert.deepEqual(classifyModelFailure(aborted), { category: "cancelled" });
        assert.deepEqual(
            classifyModelFailure(new Error("aborted"), { abortReason: new DOMException("cancel sentinel", "AbortError") }),
            {
                category: "cancelled"
            }
        );
        assert.deepEqual(classifyModelFailure(new Error("private cancellation sentinel"), { abortReason: "user_cancelled" }), { category: "cancelled" });
        assert.deepEqual(classifyModelFailure(timedOut), { category: "network" });
        const timeoutReason = new DOMException("deadline sentinel", "TimeoutError");
        const abortedTimeout = Object.assign(new Error("operation aborted"), { name: "AbortError", cause: timeoutReason });
        assert.deepEqual(classifyModelFailure(abortedTimeout, { abortReason: timeoutReason }), { category: "network" });
        const requestDeadline = new ApplicationServiceError(APPLICATION_ERROR.ASSISTANT_REQUEST_TIMED_OUT, HTTP_STATUS.BAD_REQUEST);
        const deadlineAbort = Object.assign(new Error("operation aborted"), { name: "AbortError", cause: requestDeadline });
        assert.deepEqual(classifyModelFailure(deadlineAbort, { abortReason: requestDeadline }), { category: "network" });
        assert.deepEqual(classifyModelFailure(unknown), { category: "unknown" });
        const safeError = createProviderError(unknown, false);
        assert.equal(safeError.code, MODEL_EXECUTION_ERROR.PROVIDER);
        assert.doesNotMatch(JSON.stringify(safeError), privateUnknownErrorPattern);
    }
);


test(
    "an explicit HTTP status outranks incidental network wording",
    () => {
        const error = apiError(401, "invalid_api_key", "fetch failed after invalid credentials");

        assert.deepEqual(classifyModelFailure(error), { category: "provider", status: 401 });
    }
);
