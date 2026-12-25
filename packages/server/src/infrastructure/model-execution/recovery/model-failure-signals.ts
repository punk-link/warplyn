import { APPLICATION_ERROR } from "@skladno/shared";


const maxFailureNodes = 24;
const maxResponseBodyLength = 8192;
const childProperties = ["cause", "lastError", "error", "data"] as const;
const normalizedReasonSeparatorsPattern = /[\s-]+/g;
const retryAfterSecondsPattern = /^\d+(?:\.\d+)?$/;
const continuationEntityPattern = String.raw`(?:previous[_ -]response(?:[_ -]id)?|continuation(?:[_ -]token)?)`;
const missingContinuationPattern = new RegExp(
    String.raw`\b${continuationEntityPattern}\b\s+(?:(?:was|is|has(?: been)?)\s+)?(?:not found|missing|expired|no longer exists|does not exist)\b` +
        String.raw`|\b(?:no|cannot find|could not find|unable to find)\s+(?:the\s+)?${continuationEntityPattern}\b`,
    "i",
);


function asRecord(value: unknown): Record<string, unknown> | undefined {
    return value !== null && typeof value === "object" && !Array.isArray(value)
        ? value as Record<string, unknown>
        : undefined;
}


function readProperty(record: Record<string, unknown>, key: string): unknown {
    try {
        return record[key];
    } catch {
        return undefined;
    }
}


function getResponseBodyValue(record: Record<string, unknown>): unknown {
    const body = readProperty(record, "responseBody");
    if (typeof body !== "string" || body.length > maxResponseBodyLength)
        return undefined;

    try {
        return JSON.parse(body) as unknown;
    } catch {
        return undefined;
    }
}


function getFailureChildren(record: Record<string, unknown>): unknown[] {
    const children = childProperties.map((key) => readProperty(record, key));
    const errors = readProperty(record, "errors");
    if (Array.isArray(errors))
        children.push(...errors.slice(0, 8));

    const responseBodyValue = getResponseBodyValue(record);
    if (responseBodyValue !== undefined)
        children.push(responseBodyValue);

    return children.filter((child) => child !== undefined && child !== null);
}


function collectFailureNodes(error: unknown, abortReason: unknown): Record<string, unknown>[] {
    const queue = [error, abortReason];
    const seen = new WeakSet<object>();
    const nodes: Record<string, unknown>[] = [];

    while (queue.length > 0 && nodes.length < maxFailureNodes) {
        const record = asRecord(queue.shift());
        if (!record || seen.has(record))
            continue;

        seen.add(record);
        nodes.push(record);
        queue.push(...getFailureChildren(record));
    }

    return nodes;
}


function getStatus(nodes: Record<string, unknown>[]): number | undefined {
    for (const node of nodes) {
        const code = readProperty(node, "code");
        const name = readProperty(node, "name");
        if (name === "ApplicationServiceError" && code === APPLICATION_ERROR.ASSISTANT_REQUEST_TIMED_OUT)
            continue;

        const statusCode = readProperty(node, "statusCode");
        const status = readProperty(node, "status");
        const candidate = typeof statusCode === "number" ? statusCode : status;
        if (typeof candidate === "number" && Number.isInteger(candidate) && candidate >= 400 && candidate <= 599)
            return candidate;
    }

    return undefined;
}


function getRetryAfterHeader(record: Record<string, unknown>): unknown {
    const headers = readProperty(record, "responseHeaders");
    if (!headers || typeof headers !== "object" || Array.isArray(headers))
        return undefined;

    const headerRecord = headers as Record<string, unknown>;
    try {
        const name = Object.keys(headerRecord).find((key) => key.toLowerCase() === "retry-after");
        return name ? readProperty(headerRecord, name) : undefined;
    } catch {
        return undefined;
    }
}


function parseRetryAfter(value: unknown, now: number): number | undefined {
    if (typeof value !== "string")
        return undefined;

    const trimmed = value.trim();
    if (!trimmed)
        return undefined;

    if (retryAfterSecondsPattern.test(trimmed))
        return Math.max(0, Math.ceil(Number(trimmed) * 1000));

    const timestamp = Date.parse(trimmed);

    return Number.isFinite(timestamp) ? Math.max(0, timestamp - now) : undefined;
}


function getRetryAfterMs(nodes: Record<string, unknown>[], now: number): number | undefined {
    for (const node of nodes) {
        const delay = parseRetryAfter(getRetryAfterHeader(node), now);
        if (delay !== undefined)
            return delay;
    }

    return undefined;
}


function hasMissingContinuationMessage(nodes: Record<string, unknown>[]): boolean {
    return nodes.some(
        (node) => {
            const message = readProperty(node, "message");
            return typeof message === "string" && missingContinuationPattern.test(message);
        }
    );
}


function isTimeoutAbortReason(abortReason: unknown): boolean {
    if (typeof abortReason === "string") {
        const reason = abortReason.trim().toLowerCase().replace(normalizedReasonSeparatorsPattern, "_");
        return reason === "timeout" || reason === "timed_out" || reason === "deadline_exceeded";
    }

    const reason = asRecord(abortReason);
    if (!reason)
        return false;

    const name = readProperty(reason, "name");
    const code = readProperty(reason, "code");

    return (typeof name === "string" && name.trim().toLowerCase() === "timeouterror") ||
        (typeof code === "string" && code.trim().toUpperCase() === "ETIMEDOUT") ||
        (name === "ApplicationServiceError" && code === APPLICATION_ERROR.ASSISTANT_REQUEST_TIMED_OUT);
}


export function collectModelFailureSignals(error: unknown, abortReason?: unknown, now = Date.now()) {
    const nodes = collectFailureNodes(error, abortReason);
    const status = getStatus(nodes);
    const retryAfterMs = getRetryAfterMs(nodes, now);

    return {
        nodes,
        ...(status === undefined ? {} : { status }),
        ...(retryAfterMs === undefined ? {} : { retryAfterMs }),
        hasMissingContinuationMessage: hasMissingContinuationMessage(nodes),
        isTimeoutAbortReason: isTimeoutAbortReason(abortReason),
    };
}
