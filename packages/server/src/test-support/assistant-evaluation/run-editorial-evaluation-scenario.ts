import { createHash } from "node:crypto";
import { MockLanguageModelV3 } from "ai/test";
import { AI_PROVIDER } from "@skladno/shared";
import { AiSdkEditorialEngine } from "../../infrastructure/editorial/engines/ai-sdk-editorial-engine.js";
import { captureEvaluationModelCalls } from "./evaluation-model-call-capture.js";
import { gradeEditorialWriting } from "./editorial-evaluation-grading.js";
import type { EditorialWritingResult } from "./editorial-evaluation-result.js";
import { editorialEvaluationRubricVersion, type EditorialWritingScenario } from "./editorial-evaluation-scenarios.js";


export async function runEditorialEvaluationScenario(scenario: EditorialWritingScenario, responseText = scenario.fixtureOutput,
    sample = 1): Promise<EditorialWritingResult> {
    const started = performance.now();
    const model = new MockLanguageModelV3({ doStream: createTextStream(responseText) });
    const capture = captureEvaluationModelCalls(model);
    const engine = new AiSdkEditorialEngine({ languageModel: capture.model, provider: AI_PROVIDER.OPENAI, storeResponses: false });
    let completed = false;
    let text = "";
    try {
        for await (const event of engine.stream(scenario.request, new AbortController().signal)) {
            if (event.type === "completed") {
                text = event.text;
                completed = true;
            }
        }
    } catch {
        completed = false;
    }

    const checks = gradeEditorialWriting(scenario, { completed, text, assistantModelCalls: 0, editorialModelCalls: capture.count() });
    const skill = scenario.request.skill;
    if (!skill)
        throw new Error("Editorial evaluation scenarios require fixed synthetic Skill guidance.");

    return {
        id: scenario.id,
        category: "editorial",
        mode: "offline-fixture",
        status: checks.every(({ pass }) => pass) ? "passed" : "failed",
        sample,
        text,
        checks,
        selectedScope: scenario.request.articleSelection === true,
        assistantModelCalls: 0,
        editorialModelCalls: capture.count(),
        skillVersion: skill.reference.version,
        skillHash: createHash("sha256").update(skill.instructions).digest("hex"),
        latencyMs: Math.round(performance.now() - started),
        usage: { providerCalls: 0, inputTokens: null, outputTokens: null, costDollars: 0 },
        humanReview: { rubricVersion: editorialEvaluationRubricVersion, meaning: "not-reviewed", voice: "not-reviewed" },
    };
}


function createTextStream(text: string) {
    return {
        stream: new ReadableStream({
            start(controller) {
                controller.enqueue({ type: "text-start" as const, id: "editorial-evaluation" });
                controller.enqueue({ type: "text-delta" as const, id: "editorial-evaluation", delta: text });
                controller.enqueue({ type: "text-end" as const, id: "editorial-evaluation" });
                controller.enqueue({
                    type: "finish" as const, finishReason: { unified: "stop" as const, raw: undefined }, usage: {
                        inputTokens: { total: 1, noCache: 1, cacheRead: 0, cacheWrite: 0 },
                        outputTokens: { total: 1, text: 1, reasoning: 0 },
                    }
                });
                controller.close();
            },
        })
    };
}
