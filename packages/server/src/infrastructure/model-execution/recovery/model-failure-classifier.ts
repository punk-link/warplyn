import {
    AISDKError, APICallError, EmptyResponseBodyError, InvalidResponseDataError, InvalidStreamPartError,
    JSONParseError, NoContentGeneratedError, NoObjectGeneratedError, NoOutputGeneratedError, RetryError,
    TypeValidationError,
} from "ai";
import type { TelemetryAiFailure } from "@skladno/shared";

import { ModelExecutionError } from "../../../application/model-execution/errors/model-execution-error.js";
import { collectModelFailureSignals } from "./model-failure-signals.js";


type ModelFailureCategory = TelemetryAiFailure | "cancelled";


interface ModelFailureClassification {
    category: ModelFailureCategory;
    status?: number;
    retryAfterMs?: number;
}


interface ModelFailureOptions {
    hadPreviousResponseId?: boolean;
    abortReason?: unknown;
    now?: number;
}


const providerCodeCategoryByCode = new Map<string, ModelFailureCategory>(
    [
        ["previous_response_not_found", "session_expired"], ["continuation_expired", "session_expired"], ["session_expired", "session_expired"],
        ["connection_error", "network"], ["overloaded_error", "network"], ["rate_limit_error", "network"], ["rate_limit_exceeded", "network"],
        ["request_timeout", "network"], ["server_error", "network"], ["service_unavailable", "network"],
        ["temporarily_unavailable", "network"], ["timeout", "network"],
        ["invalid_json", "invalid_output"], ["invalid_output", "invalid_output"], ["invalid_response_format", "invalid_output"],
        ["json_parse_error", "invalid_output"], ["output_validation_failed", "invalid_output"], ["type_validation_error", "invalid_output"],
        ["validation_error", "invalid_output"], ["empty_response", "incomplete_stream"], ["incomplete_stream", "incomplete_stream"],
        ["missing_completion", "incomplete_stream"], ["authentication_error", "provider"], ["forbidden", "provider"],
        ["insufficient_quota", "provider"], ["invalid_api_key", "provider"], ["invalid_request_error", "provider"],
        ["model_not_found", "provider"], ["permission_denied", "provider"], ["unsupported_parameter", "provider"],
    ]
);
const abortReasonNames = new Set(["abort", "aborted", "abort_err", "aborterror", "cancel", "canceled", "cancelled", "user_canceled", "user_cancelled"]);
const normalizedSeparatorsPattern = /[\s-]+/g;
const networkFailureMessagePattern = /\b(?:failed to fetch|fetch failed|network error|socket hang up|connection (?:refused|reset)|timed out)\b/i;
const networkSystemCodes = new Set(
    [
        "ECONNABORTED", "ECONNREFUSED", "ECONNRESET", "EAI_AGAIN", "ENETDOWN", "ENETUNREACH", "ENOTFOUND",
        "EPIPE", "ETIMEDOUT",
    ]
);


function readProperty(record: Record<string, unknown>, key: string): unknown {
    try {
        return record[key];
    } catch {
        return undefined;
    }
}


function getNormalizedString(record: Record<string, unknown>, key: string): string | undefined {
    const value = readProperty(record, key);
    if (typeof value !== "string")
        return undefined;

    return value.trim().toLowerCase().replace(normalizedSeparatorsPattern, "_");
}


function isAbortFailure(nodes: Record<string, unknown>[], abortReason: unknown): boolean {
    const reason = abortReason !== null && typeof abortReason === "object" && !Array.isArray(abortReason)
        ? abortReason as Record<string, unknown>
        : undefined;
    const reasonName = typeof abortReason === "string"
        ? abortReason.trim().toLowerCase().replace(normalizedSeparatorsPattern, "_")
        : getNormalizedString(reason ?? {}, "name");

    if (reasonName && abortReasonNames.has(reasonName))
        return true;

    return nodes.some(
        (node) => {
            const name = getNormalizedString(node, "name");
            const code = getNormalizedString(node, "code");
            const retryReason = getNormalizedString(node, "reason");

            return name === "aborterror" || code === "abort_err" || retryReason === "abort";
        }
    );
}


function isTimeoutFailure(nodes: Record<string, unknown>[]): boolean {
    return nodes.some(
        (node) => getNormalizedString(node, "name") === "timeouterror" ||
        getNormalizedString(node, "code") === "etimedout"
    );
}


function getProviderCodeCategory(nodes: Record<string, unknown>[]): ModelFailureCategory | undefined {
    for (const node of nodes) {
        const code = getNormalizedString(node, "code") ?? getNormalizedString(node, "errorCode") ?? getNormalizedString(node, "type");
        const category = code ? providerCodeCategoryByCode.get(code) : undefined;
        if (category)
            return category;
    }

    return undefined;
}


function hasInvalidOutputSdkError(nodes: Record<string, unknown>[]): boolean {
    return nodes.some(
        (node) => NoObjectGeneratedError.isInstance(node) || TypeValidationError.isInstance(node) ||
        JSONParseError.isInstance(node) || InvalidResponseDataError.isInstance(node)
    );
}


function hasIncompleteStreamSdkError(nodes: Record<string, unknown>[]): boolean {
    return nodes.some(
        (node) => EmptyResponseBodyError.isInstance(node) || InvalidStreamPartError.isInstance(node) ||
        NoContentGeneratedError.isInstance(node) || NoOutputGeneratedError.isInstance(node)
    );
}


function hasNetworkSystemCode(nodes: Record<string, unknown>[]): boolean {
    return nodes.some(
        (node) => {
            const code = readProperty(node, "code");
            return typeof code === "string" && networkSystemCodes.has(code.toUpperCase());
        }
    );
}


function hasKnownNetworkMessage(nodes: Record<string, unknown>[]): boolean {
    return nodes.some(
        (node) => {
            const message = readProperty(node, "message");
            return typeof message === "string" && networkFailureMessagePattern.test(message);
        }
    );
}


function getStatusCategory(status: number | undefined): ModelFailureCategory | undefined {
    if (status === undefined)
        return undefined;

    if (status === 408 || status === 425 || status === 429 || status >= 500)
        return "network";

    return "provider";
}


function isContinuationStatusCompatible(status: number | undefined): boolean {
    return status === undefined || status === 404 || status === 410;
}


function getExistingEngineFailure(error: unknown): ModelFailureClassification | undefined {
    if (!(error instanceof ModelExecutionError))
        return undefined;

    return { category: error.code };
}


function withStatus(category: ModelFailureCategory, status: number | undefined): ModelFailureClassification {
    return { category, ...(status === undefined ? {} : { status }) };
}


function classifyProviderCode(
    category: ModelFailureCategory | undefined,
    options: ModelFailureOptions,
    status: number | undefined,
): ModelFailureClassification | undefined {
    if (!category || category === "session_expired" &&
        (!options.hadPreviousResponseId || !isContinuationStatusCompatible(status)))
        return undefined;

    return withStatus(category, status);
}


function classifyStatus(status: number | undefined): ModelFailureClassification | undefined {
    const category = getStatusCategory(status);
    return category ? withStatus(category, status) : undefined;
}


function classifyStructuredOutput(nodes: Record<string, unknown>[]): ModelFailureClassification | undefined {
    if (hasInvalidOutputSdkError(nodes))
        return { category: "invalid_output" };

    if (hasIncompleteStreamSdkError(nodes))
        return { category: "incomplete_stream" };

    return undefined;
}


function classifyKnownSdkError(nodes: Record<string, unknown>[]): ModelFailureClassification | undefined {
    const isSdkFailure = nodes.some((node) => AISDKError.isInstance(node) || APICallError.isInstance(node) || RetryError.isInstance(node));
    return isSdkFailure ? { category: "provider" } : undefined;
}


function classifyCancellation(
    nodes: Record<string, unknown>[],
    options: ModelFailureOptions,
    status: number | undefined,
): ModelFailureClassification | undefined {
    return isAbortFailure(nodes, options.abortReason) ? withStatus("cancelled", status) : undefined;
}


function classifyTimeout(nodes: Record<string, unknown>[], status: number | undefined): ModelFailureClassification | undefined {
    return isTimeoutFailure(nodes) ? withStatus("network", status) : undefined;
}


function classifyContinuationMessage(
    hasMissingContinuationMessage: boolean,
    options: ModelFailureOptions,
    status: number | undefined,
): ModelFailureClassification | undefined {
    const isExpiredContinuation = options.hadPreviousResponseId && isContinuationStatusCompatible(status) && hasMissingContinuationMessage;
    return isExpiredContinuation ? withStatus("session_expired", status) : undefined;
}


function classifyNetworkFailure(nodes: Record<string, unknown>[]): ModelFailureClassification | undefined {
    const isNetworkFailure = hasNetworkSystemCode(nodes) || hasKnownNetworkMessage(nodes);
    return isNetworkFailure ? { category: "network" } : undefined;
}


function classifyFromSignals(
    signals: ReturnType<typeof collectModelFailureSignals>,
    options: ModelFailureOptions,
): ModelFailureClassification | undefined {
    const { nodes, status } = signals;
    if (signals.isTimeoutAbortReason)
        return withStatus("network", status);

    const cancellation = classifyCancellation(nodes, options, status);
    if (cancellation)
        return cancellation;

    const timeout = classifyTimeout(nodes, status);
    if (timeout)
        return timeout;

    const providerCode = classifyProviderCode(getProviderCodeCategory(nodes), options, status);
    if (providerCode)
        return providerCode;

    const continuation = classifyContinuationMessage(signals.hasMissingContinuationMessage, options, status);
    if (continuation)
        return continuation;

    const statusFailure = classifyStatus(status);
    if (statusFailure)
        return statusFailure;

    const structuredOutput = classifyStructuredOutput(nodes);
    if (structuredOutput)
        return structuredOutput;

    const networkFailure = classifyNetworkFailure(nodes);
    if (networkFailure)
        return networkFailure;

    return classifyKnownSdkError(nodes);
}


export function classifyModelFailure(error: unknown, options: ModelFailureOptions = {}): ModelFailureClassification {
    const existingFailure = getExistingEngineFailure(error);
    if (existingFailure)
        return existingFailure;

    const now = typeof options.now === "number" ? options.now : Date.now();
    const signals = collectModelFailureSignals(error, options.abortReason, now);
    const classification = classifyFromSignals(signals, options);

    return classification
        ? { ...classification, ...(signals.retryAfterMs === undefined ? {} : { retryAfterMs: signals.retryAfterMs }) }
        : { category: "unknown" };
}
