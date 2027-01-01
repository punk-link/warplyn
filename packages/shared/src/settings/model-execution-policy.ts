export interface ModelExecutionPolicy {
    /** Maximum time before the first streamed model output, in milliseconds. Null disables this limit. */
    firstTokenTimeoutMs: number | null;
    /** Maximum quiet time between streamed output, in milliseconds. Null disables this limit. */
    streamInactivityTimeoutMs: number | null;
    /** Provider retries after the initial attempt. */
    maxRetries: number;
    /** Maximum provider Retry-After delay accepted for an application retry, in milliseconds. */
    maxRetryAfterMs: number;
}


export interface ModelExecutionPolicySettings {
    defaults: ModelExecutionPolicy;
    connectionOverrides: Record<string, Partial<ModelExecutionPolicy>>;
}


export const defaultModelExecutionPolicy: ModelExecutionPolicy = {
    firstTokenTimeoutMs: 30_000,
    streamInactivityTimeoutMs: 30_000,
    maxRetries: 1,
    maxRetryAfterMs: 5_000,
};


export const modelExecutionPolicyLimits = {
    timeoutMinimumMs: 1_000,
    timeoutMaximumMs: 600_000,
    retryMaximum: 5,
    retryAfterMaximumMs: 60_000,
    maxConnectionIdLength: 200,
    maxConnectionOverrides: 100,
} as const;


export const defaultModelExecutionPolicySettings: ModelExecutionPolicySettings = {
    defaults: defaultModelExecutionPolicy,
    connectionOverrides: {},
};


export function resolveModelExecutionPolicy(
    settings: ModelExecutionPolicySettings,
    connectionId?: string,
): ModelExecutionPolicy {
    const override = connectionId ? settings.connectionOverrides[connectionId] : undefined;
    return { ...settings.defaults, ...override };
}


export function normalizeModelExecutionPolicySettings(value: unknown): ModelExecutionPolicySettings {
    if (!isRecord(value))
        return defaultModelExecutionPolicySettings;

    const defaults = normalizePolicy(value.defaults, defaultModelExecutionPolicy);
    const rawOverrides = isRecord(value.connectionOverrides) ? value.connectionOverrides : {};
    const connectionOverrides = Object.fromEntries(
        Object.entries(rawOverrides).flatMap(
            ([connectionId, rawPolicy]) => {
                if (!connectionId || connectionId.length > modelExecutionPolicyLimits.maxConnectionIdLength || !isRecord(rawPolicy))
                    return [];

                const override = Object.fromEntries(
                    policyFields.flatMap(
                        (field) => isPolicyFieldValue(field, rawPolicy[field])
                            ? [[field, rawPolicy[field]]]
                            : []
                    )
                ) as Partial<ModelExecutionPolicy>;
                return Object.keys(override).length > 0 ? [[connectionId, override]] : [];
            }
        )
    );

    return { defaults, connectionOverrides };
}


const policyFields = ["firstTokenTimeoutMs", "streamInactivityTimeoutMs", "maxRetries", "maxRetryAfterMs"] as const;
type PolicyField = typeof policyFields[number];


function isRecord(value: unknown): value is Record<string, unknown> {
    return Boolean(value && typeof value === "object" && !Array.isArray(value));
}


function isTimeout(value: unknown): value is number | null {
    return value === null || (typeof value === "number" && Number.isInteger(value) &&
        value >= modelExecutionPolicyLimits.timeoutMinimumMs && value <= modelExecutionPolicyLimits.timeoutMaximumMs);
}


function isPolicyFieldValue(field: PolicyField, value: unknown): boolean {
    if (field === "firstTokenTimeoutMs" || field === "streamInactivityTimeoutMs")
        return isTimeout(value);

    if (field === "maxRetries")
        return typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= modelExecutionPolicyLimits.retryMaximum;

    return typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= modelExecutionPolicyLimits.retryAfterMaximumMs;
}


function normalizePolicy(value: unknown, fallback: ModelExecutionPolicy): ModelExecutionPolicy {
    if (!isRecord(value))
        return fallback;

    return {
        firstTokenTimeoutMs: isTimeout(value.firstTokenTimeoutMs) ? value.firstTokenTimeoutMs : fallback.firstTokenTimeoutMs,
        streamInactivityTimeoutMs: isTimeout(value.streamInactivityTimeoutMs) ? value.streamInactivityTimeoutMs : fallback.streamInactivityTimeoutMs,
        maxRetries: isPolicyFieldValue("maxRetries", value.maxRetries) ? value.maxRetries as number : fallback.maxRetries,
        maxRetryAfterMs: isPolicyFieldValue("maxRetryAfterMs", value.maxRetryAfterMs) ? value.maxRetryAfterMs as number : fallback.maxRetryAfterMs,
    };
}
