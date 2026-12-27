import type { EvaluationDiscovery } from "./contracts/evaluation-discovery.js";


export function toEvaluationDiscovery(value: unknown): EvaluationDiscovery[] {
    if (!value || typeof value !== "object" || !("operationId" in value) || typeof value.operationId !== "string" ||
        !("classification" in value) || typeof value.classification !== "string")
        return [];

    const capability = getString(value, "capability");
    const destination = getString(value, "destination");

    return [
        {
            operationId: value.operationId,
            classification: value.classification,
            ...(capability ? { capability } : {}),
            ...(destination ? { destination } : {})
        }
    ];
}


function getString(value: object, key: string): string | undefined {
    const candidate = Reflect.get(value, key);
    return typeof candidate === "string" ? candidate : undefined;
}


export function getSelectionArticleContext(value: unknown): string[] {
    if (!isSelectionPayload(value))
        return collectStringValues(value);

    return [value.selectedSource, ...extractFormattedSelectionContext(value.readOnlyContext), getString(value, "authorGuidance") ?? ""].filter(Boolean);
}


function extractFormattedSelectionContext(value: string): string[] {
    const contextValuePattern = /(?:Preceding|Following) context:\s*("(?:\\.|[^"\\])*")/gu;
    const context = [];
    for (const match of value.matchAll(contextValuePattern)) {
        try {
            const parsed: unknown = JSON.parse(match[1]);
            if (typeof parsed === "string")
                context.push(parsed);
        } catch {
            continue;
        }
    }

    return context;
}


export function collectStringValues(value: unknown): string[] {
    if (typeof value === "string")
        return [value];

    if (Array.isArray(value))
        return value.flatMap(collectStringValues);

    if (value && typeof value === "object")
        return Object.values(value).flatMap(collectStringValues);

    return [];
}


export function isSelectionPayload(value: unknown): value is { selectedSource: string; readOnlyContext: string } {
    return Boolean(
        value && typeof value === "object" && "selectedSource" in value && typeof value.selectedSource === "string" &&
        "readOnlyContext" in value && typeof value.readOnlyContext === "string"
    );
}
