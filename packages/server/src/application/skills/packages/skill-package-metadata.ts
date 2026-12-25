import { defaultSkillExecution, isSkillExecution, type AssistantSkillSummary } from "@skladno/shared";

type PackageBehavior = Pick<AssistantSkillSummary, "execution" | "scopes" | "presentation">;


export function parseSkillBehavior(metadata: Record<string, unknown>): PackageBehavior | undefined {
    const execution = metadata.execution === undefined ? defaultSkillExecution : metadata.execution;
    const scopes = metadata.scopes === undefined ? ["article", "selection"] : metadata.scopes;
    if (
        !isSkillExecution(execution) ||
        !Array.isArray(scopes) ||
        !scopes.length ||
        scopes.length > 2 ||
        !scopes.every((scope): scope is "article" | "selection" => scope === "article" || scope === "selection") ||
        new Set(scopes).size !== scopes.length ||
        (execution.capability === "translate" && scopes.includes("selection"))
    )
        return undefined;

    return parsePresentation(metadata.presentation, { execution, scopes });
}


function parsePresentation(presentation: unknown, behavior: PackageBehavior): PackageBehavior | undefined {
    if (presentation === undefined)
        return behavior;

    const parsed = parsePresentationValue(presentation);
    if (!parsed)
        return undefined;

    return { ...behavior, presentation: parsed };
}


function parsePresentationValue(value: unknown): NonNullable<PackageBehavior["presentation"]> | undefined {
    if (!isPresentationRecord(value) || !hasValidPresentationOrder(value.order) || !hasSupportedPresentationKeys(value))
        return undefined;

    const label = value.label;
    const hint = value.hint;
    const speedHint = value.speedHint;
    if (!isOptionalMessageId(label) || !isOptionalMessageId(hint) || !isOptionalMessageId(speedHint))
        return undefined;

    return {
        order: value.order,
        ...(label ? { label } : {}),
        ...(hint ? { hint } : {}),
        ...(speedHint ? { speedHint } : {}),
    };
}


function isPresentationRecord(value: unknown): value is Record<string, unknown> {
    return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}


function hasValidPresentationOrder(value: unknown): value is number {
    return typeof value === "number" && Number.isSafeInteger(value);
}


function hasSupportedPresentationKeys(value: Record<string, unknown>): boolean {
    const supportedKeys = new Set(["order", "label", "hint", "speedHint"]);
    return Object.keys(value).every((key) => supportedKeys.has(key));
}


function isOptionalMessageId(value: unknown): value is string | undefined {
    return value === undefined || isMessageId(value);
}


function isMessageId(value: unknown): value is string {
    const assistantSkillLabelPattern = /^assistant\.skill\.[a-zA-Z]+\.(label|hint|speedHint)$/;
    return typeof value === "string" && assistantSkillLabelPattern.test(value);
}
