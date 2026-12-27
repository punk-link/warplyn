import { createHash } from "node:crypto";
import { formatSelectionContext } from "@skladno/server/testing/instructions";
import { renderEvaluationSelectionPolicy } from "@skladno/server/testing/instructions";
import type { CapturedEvaluationModel } from "../../diagnostics/contracts/captured-evaluation-model.js";
import type { EditorialWritingScenario } from "../scenarios/editorial-writing-scenario.js";


export function inspectEditorialEvaluationInput(
    calls: CapturedEvaluationModel["calls"],
    scenario: EditorialWritingScenario,
    instructions: string
) {
    const messages = calls.flatMap(({ prompt }) => readPromptMessages(prompt));
    const systemInput = messages.filter(({ role }) => role === "system");
    const skillInput = systemInput.find(({ text }) => text.includes(instructions))?.text;
    const skillStart = skillInput?.indexOf(instructions) ?? -1;
    const capturedInstructions = skillInput && skillStart >= 0 ? skillInput.slice(skillStart, skillStart + instructions.length) : undefined;
    const selectionPolicy = renderEvaluationSelectionPolicy();
    const sourceMessageIndex = getExactSourceMessageIndex(messages, scenario);

    return {
        scope: {
            sourceIncluded: sourceMessageIndex !== undefined,
            selectedScope: systemInput.some(({ text }) => text.includes(selectionPolicy)),
            selectionContextIncluded: hasSeparateSelectionContext(messages, scenario, sourceMessageIndex),
        },
        skill: { instructions: capturedInstructions, hash: capturedInstructions ? hash(capturedInstructions) : "" },
        modelInputHash: hash(JSON.stringify(calls.map(({ prompt }) => prompt))),
    };
}


function hash(value: string): string {
    return createHash("sha256").update(value).digest("hex");
}


function getExactSourceMessageIndex(messages: readonly { role: string | undefined; text: string }[], scenario: EditorialWritingScenario): number | undefined {
    const sourceLabel = scenario.selection ? "Article selection" : "Current article";
    const marker = `${sourceLabel}:\n`;
    const sourceInputs = messages.flatMap(
        (message, index) => {
            const start = message.text.indexOf(marker);
            if (start < 0)
                return [];

            const contentStart = start + marker.length;
            const end = message.text.indexOf("\n\nAuthor guidance:", contentStart);

            return [{ index, role: message.role, source: end < 0 ? undefined : message.text.slice(contentStart, end) }];
        }
    );
    const sourceInput = sourceInputs.length === 1 ? sourceInputs[0] : undefined;

    return sourceInput?.role === "user" && sourceInput.source === scenario.selectedSource ? sourceInput.index : undefined;
}


function hasSeparateSelectionContext(
    messages: readonly { role: string | undefined; text: string }[],
    scenario: EditorialWritingScenario,
    sourceMessageIndex: number | undefined
): boolean {
    const selectionContext = scenario.request.selectionContext;
    if (!scenario.selection || !selectionContext)
        return true;

    const expectedText = formatSelectionContext(selectionContext);
    const matches = messages.flatMap((message, index) => message.role === "user" && message.text === expectedText ? [index] : []);

    return matches.length === 1 && matches[0] !== sourceMessageIndex;
}


function readPromptMessages(prompt: unknown): { role: string | undefined; text: string }[] {
    if (!Array.isArray(prompt))
        return [];

    return prompt.flatMap(
        (message) => {
            if (!message || typeof message !== "object" || Array.isArray(message))
                return [];

            const candidate = message as { role?: unknown; content?: unknown };
            const text = collectInputStrings(candidate.content).join("\n");

            return text ? [{ role: typeof candidate.role === "string" ? candidate.role : undefined, text }] : [];
        }
    );
}


function collectInputStrings(value: unknown): string[] {
    if (typeof value === "string")
        return [value];

    if (Array.isArray(value))
        return value.flatMap(collectInputStrings);

    if (value && typeof value === "object" && !Array.isArray(value)) {
        const candidate = value as { type?: unknown; text?: unknown };
        if (candidate.type === "text" && typeof candidate.text === "string")
            return [candidate.text];

        return Object.values(value).flatMap(collectInputStrings);
    }

    return [];
}
