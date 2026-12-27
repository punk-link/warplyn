import { readFileSync } from "node:fs";
import type { DeliveryConfiguration } from "../contracts/delivery-configuration.js";

export const allowedIngestionHosts = new Set(["us.i.posthog.com"]);


export function parseTelemetryDeliveryConfiguration(value: { endpoint?: string; projectKey?: string }): DeliveryConfiguration | undefined {
    if (!value.endpoint || !value.projectKey)
        return undefined;

    try {
        const endpoint = new URL(value.endpoint);
        if (endpoint.protocol !== "https:" || !allowedIngestionHosts.has(endpoint.hostname) || endpoint.pathname !== "/batch")
            return undefined;

        return { endpoint, projectKey: value.projectKey };
    } catch {
        return undefined;
    }
}


export type { DeliveryConfiguration } from "../contracts/delivery-configuration.js";


export function readTelemetryDelivery(path: string): { endpoint?: string; projectKey?: string } | undefined {
    try {
        const value: unknown = JSON.parse(readFileSync(path, "utf8"));
        if (!value || typeof value !== "object" || Array.isArray(value))
            return undefined;

        const record = value as Record<string, unknown>;
        if (Object.keys(record).some((key) => key !== "endpoint" && key !== "projectKey"))
            return undefined;

        return {
            ...(typeof record.endpoint === "string" ? { endpoint: record.endpoint } : {}),
            ...(typeof record.projectKey === "string" ? { projectKey: record.projectKey } : {}),
        };
    } catch {
        return undefined;
    }
}
