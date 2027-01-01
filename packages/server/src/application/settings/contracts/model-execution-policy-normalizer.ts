import {
    APPLICATION_ERROR,
    modelExecutionPolicyLimits,
    type ModelExecutionPolicy,
    type ModelExecutionPolicySettings,
} from "@skladno/shared";
import { failure, success, type ApplicationResult } from "../../errors/application-result.js";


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


function hasInvalidPolicy(value: unknown, partial: boolean): boolean {
    if (!isRecord(value))
        return true;

    for (const field of policyFields) {
        if (partial && value[field] === undefined)
            continue;

        if (!isPolicyFieldValue(field, value[field]))
            return true;
    }

    return Object.keys(value).some((field) => !policyFields.includes(field as PolicyField));
}


export function prepareModelExecutionPolicySettings(value: unknown): ApplicationResult<ModelExecutionPolicySettings> {
    if (!isRecord(value) || hasInvalidPolicy(value.defaults, false) || !isRecord(value.connectionOverrides))
        return failure(APPLICATION_ERROR.INVALID_REQUEST);

    const entries = Object.entries(value.connectionOverrides);
    if (entries.length > modelExecutionPolicyLimits.maxConnectionOverrides || entries.some(
        ([connectionId, override]) =>
            !connectionId || connectionId.length > modelExecutionPolicyLimits.maxConnectionIdLength || hasInvalidPolicy(override, true)
    ))
        return failure(APPLICATION_ERROR.INVALID_REQUEST);

    const connectionOverrides = Object.fromEntries(
        entries.map(
            ([connectionId, override]) => [
                connectionId,
                Object.fromEntries(
                    policyFields.flatMap(
                        (field) => {
                            const candidate = (override as Record<string, unknown>)[field];
                            return candidate === undefined ? [] : [[field, candidate]];
                        }
                    )
                ),
            ]
        )
    ) as ModelExecutionPolicySettings["connectionOverrides"];

    return success({ defaults: value.defaults as ModelExecutionPolicy, connectionOverrides });
}
