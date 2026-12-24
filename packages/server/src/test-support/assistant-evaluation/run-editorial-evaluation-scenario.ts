import { createHash } from "node:crypto";
import type { LanguageModel } from "ai";
import { MockLanguageModelV3 } from "ai/test";
import { AI_PROVIDER } from "@skladno/shared";
import { formatSelectionContext } from "../../application/capabilities/contracts/selection-context.js";
import type { EditorialEngineEvent } from "../../application/editorial/engine/editorial-engine-event.js";
import { AiSdkEditorialEngine } from "../../infrastructure/editorial/engines/ai-sdk-editorial-engine.js";
import { AssistantInstructionSource } from "../../infrastructure/instructions/assistant-instruction-source.js";
import { captureEvaluationModelCalls } from "./evaluation-model-call-capture.js";
import type { CapturedEvaluationModel } from "./captured-evaluation-model.js";
import type { EditorialEvaluationExecutionBoundary } from "./editorial-evaluation-execution-boundary.js";
import { gradeEditorialWriting } from "./editorial-evaluation-grading.js";
import type { EditorialWritingResult } from "./editorial-writing-result.js";
import { allowlistedStageDiagnostics, createEvaluationTelemetry } from "./evaluation-diagnostics.js";
import { editorialEvaluationRubricVersion, type EditorialWritingScenario } from "./editorial-evaluation-scenarios.js";


type EvaluationModelRole = "assistant" | "editorial";
type EvaluationModelCapture = (
    role: EvaluationModelRole,
    model: Exclude<LanguageModel, string>,
    transform?: Parameters<typeof captureEvaluationModelCalls>[1]
) => CapturedEvaluationModel["model"];


export async function runEditorialEvaluationScenario(
    scenario: EditorialWritingScenario,
    responseText = scenario.fixtureOutput,
    sample = 1,
    execution: EditorialEvaluationExecutionBoundary = runEditorialEvaluationThroughProductionEngine
): Promise<EditorialWritingResult> {
    const request = { ...scenario.request };
    const skill = request.skill;
    if (!skill)
        throw new Error("Editorial evaluation scenarios require fixed synthetic Skill guidance.");

    const started = performance.now();
    const telemetry = createEvaluationTelemetry();
    const captures: Record<EvaluationModelRole, CapturedEvaluationModel[]> = { assistant: [], editorial: [] };
    const captureModel: EvaluationModelCapture = (role, model, transform) => {
        const capture = captureEvaluationModelCalls(model, transform);
        captures[role].push(capture);
        return capture.model;
    };
    const output = await captureEditorialOutput(execution, request, responseText, captureModel, telemetry.source);

    const editorialCalls = captures.editorial.flatMap(({ calls }) => calls);
    const capturedMessages = editorialCalls.flatMap(({ prompt }) => readPromptMessages(prompt));
    const systemInput = capturedMessages.filter(({ role }) => role === "system");
    const skillInput = systemInput.find(({ text }) => text.includes(skill.instructions))?.text;
    const skillStart = skillInput?.indexOf(skill.instructions) ?? -1;
    const skillInstructions = skillInput && skillStart >= 0 ? skillInput.slice(skillStart, skillStart + skill.instructions.length) : undefined;
    const selectionPolicy = new AssistantInstructionSource().render("assistant.selection-context-policy", {}).text;
    const sourceMessageIndex = getExactSourceMessageIndex(capturedMessages, scenario);
    const sourceIncluded = sourceMessageIndex !== undefined;
    const selectionContextIncluded = hasSeparateSelectionContext(capturedMessages, scenario, sourceMessageIndex);
    const skillHash = skillInstructions ? createHash("sha256").update(skillInstructions).digest("hex") : "";
    const assistantModelCalls = countCapturedCalls(captures.assistant);
    const editorialModelCalls = countCapturedCalls(captures.editorial);
    const modelInputHash = createHash("sha256").update(JSON.stringify(editorialCalls.map(({ prompt }) => prompt))).digest("hex");
    const stageDiagnostics = allowlistedStageDiagnostics(telemetry.events);
    const selectedScope = systemInput.some(({ text }) => text.includes(selectionPolicy));
    const checks = gradeEditorialWriting(
        scenario,
        {
            completed: output.completed,
            text: output.text,
            assistantModelCalls,
            editorialModelCalls,
            sourceIncluded,
            selectedScope,
            selectionPolicyIncluded: selectedScope,
            selectionContextIncluded,
            skillInstructions,
            skillHash,
        }
    );

    return {
        scenario: { id: scenario.id, category: "editorial", sample },
        execution: {
            mode: "offline-fixture",
            status: checks.every(({ pass }) => pass) ? "passed" : "failed",
            failureCategory: null,
            failureOrigin: "none",
            latencyMs: Math.round(performance.now() - started),
            stageDiagnostics,
            attempts: { assistantModelCalls, editorialModelCalls },
        },
        response: { text: output.text, checks, selectedScope },
        models: { assistantCalls: assistantModelCalls, editorialCalls: editorialModelCalls, inputHash: modelInputHash },
        skill: { version: skill.reference.version, hash: skillHash },
        usage: { providerCalls: 0, inputTokens: null, outputTokens: null, costDollars: 0 },
        humanReview: { rubricVersion: editorialEvaluationRubricVersion, meaning: "not-reviewed", voice: "not-reviewed" },
    };
}


async function captureEditorialOutput(
    execution: EditorialEvaluationExecutionBoundary,
    request: EditorialWritingScenario["request"],
    responseText: string,
    captureModel: EvaluationModelCapture,
    telemetry: ReturnType<typeof createEvaluationTelemetry>["source"],
): Promise<{ completed: boolean; text: string }> {
    let completed = false;
    let text = "";
    try {
        const stream = await execution({ request, responseText, signal: new AbortController().signal, captureModel, telemetry });
        for await (const event of stream) {
            if (event.type === "completed") {
                text = event.text;
                completed = true;
            }
        }
    } catch {
        completed = false;
    }

    return { completed, text };
}


export function runEditorialEvaluationThroughProductionEngine(input: Parameters<EditorialEvaluationExecutionBoundary>[0]): AsyncIterable<EditorialEngineEvent> {
    const model = input.captureModel("editorial", new MockLanguageModelV3({ doStream: createTextStream(input.responseText) }));
    const engine = new AiSdkEditorialEngine(
        {
            languageModel: model,
            provider: AI_PROVIDER.OPENAI,
            storeResponses: false,
            telemetry: input.telemetry
        }
    );
    return engine.stream(input.request, input.signal);
}


function countCapturedCalls(captures: readonly CapturedEvaluationModel[]): number {
    return captures.reduce((count, capture) => count + capture.count(), 0);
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


function createTextStream(text: string) {
    return {
        stream: new ReadableStream(
            {
                start(controller) {
                    controller.enqueue({ type: "text-start" as const, id: "editorial-evaluation" });
                    controller.enqueue({ type: "text-delta" as const, id: "editorial-evaluation", delta: text });
                    controller.enqueue({ type: "text-end" as const, id: "editorial-evaluation" });
                    controller.enqueue(
                        {
                            type: "finish" as const,
                            finishReason: { unified: "stop" as const, raw: undefined },
                            usage: {
                                inputTokens: { total: 1, noCache: 1, cacheRead: 0, cacheWrite: 0 },
                                outputTokens: { total: 1, text: 1, reasoning: 0 },
                            }
                        }
                    );
                    controller.close();
                },
            }
        )
    };
}
