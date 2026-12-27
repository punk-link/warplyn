import type { LanguageModel } from "ai";
import { MockLanguageModelV3 } from "ai/test";
import { AI_PROVIDER } from "@skladno/shared";
import { type EditorialEngineEvent } from "@skladno/server/testing/model-contracts";
import { createEditorialEngine } from "@skladno/server/testing/models";
import { captureEvaluationModelCalls } from "../../diagnostics/evaluation-model-call-capture.js";
import type { CapturedEvaluationModel } from "../../diagnostics/contracts/captured-evaluation-model.js";
import type { EditorialEvaluationExecutionBoundary } from "./editorial-evaluation-execution-boundary.js";
import { gradeEditorialWriting } from "../grading/editorial-evaluation-grading.js";
import type { EditorialWritingResult } from "../results/editorial-writing-result.js";
import { allowlistedStageDiagnostics, createEvaluationTelemetry } from "../../diagnostics/evaluation-diagnostics.js";
import { editorialEvaluationRubricVersion, type EditorialWritingScenario } from "../scenarios/editorial-evaluation-scenarios.js";
import { inspectEditorialEvaluationInput } from "./inspect-editorial-evaluation-input.js";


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
    const capture = await captureEditorialScenario(execution, request, responseText);
    const input = inspectEditorialEvaluationInput(capture.models.requests, scenario, skill.instructions);
    const graded = gradeEditorialCapture(scenario, skill.reference.version, capture, input);

    return createEditorialResult(scenario.id, sample, graded, capture, started);
}


async function captureEditorialScenario(
    execution: EditorialEvaluationExecutionBoundary,
    request: EditorialWritingScenario["request"],
    responseText: string
) {
    const telemetry = createEvaluationTelemetry();
    const captures: Record<EvaluationModelRole, CapturedEvaluationModel[]> = { assistant: [], editorial: [] };
    const captureModel: EvaluationModelCapture = (role, model, transform) => {
        const capture = captureEvaluationModelCalls(model, transform);
        captures[role].push(capture);
        return capture.model;
    };
    const output = await captureEditorialOutput(execution, request, responseText, captureModel, telemetry.source);

    return {
        output,
        models: {
            assistantCalls: countCapturedCalls(captures.assistant),
            editorialCalls: countCapturedCalls(captures.editorial),
            requests: captures.editorial.flatMap(({ calls }) => calls),
        },
        stageDiagnostics: allowlistedStageDiagnostics(telemetry.events),
    };
}


function gradeEditorialCapture(
    scenario: EditorialWritingScenario,
    skillVersion: string,
    capture: Awaited<ReturnType<typeof captureEditorialScenario>>,
    input: ReturnType<typeof inspectEditorialEvaluationInput>
): Pick<EditorialWritingResult, "response" | "models" | "skill"> {
    const { selectedScope, sourceIncluded, selectionContextIncluded } = input.scope;
    const { assistantCalls, editorialCalls } = capture.models;
    const checks = gradeEditorialWriting(
        scenario,
        {
            ...capture.output,
            assistantModelCalls: assistantCalls,
            editorialModelCalls: editorialCalls,
            sourceIncluded,
            selectedScope,
            selectionPolicyIncluded: selectedScope,
            selectionContextIncluded,
            skillInstructions: input.skill.instructions,
            skillHash: input.skill.hash,
        }
    );

    return {
        response: { text: capture.output.text, checks, selectedScope },
        models: { assistantCalls, editorialCalls, inputHash: input.modelInputHash },
        skill: { version: skillVersion, hash: input.skill.hash },
    };
}


function createEditorialResult(
    scenarioId: string,
    sample: number,
    graded: Pick<EditorialWritingResult, "response" | "models" | "skill">,
    capture: Awaited<ReturnType<typeof captureEditorialScenario>>,
    started: number
): EditorialWritingResult {
    return {
        scenario: { id: scenarioId, category: "editorial", sample },
        execution: {
            mode: "offline-fixture",
            status: graded.response.checks.every(({ pass }) => pass) ? "passed" : "failed",
            failureCategory: null,
            failureOrigin: "none",
            latencyMs: Math.round(performance.now() - started),
            stageDiagnostics: capture.stageDiagnostics,
            attempts: { assistantModelCalls: capture.models.assistantCalls, editorialModelCalls: capture.models.editorialCalls },
        },
        ...graded,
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
    const engine = createEditorialEngine(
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


function createTextStream(text: string) {
    const stream = new ReadableStream(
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
    );

    return {
        stream: stream
    };
}
