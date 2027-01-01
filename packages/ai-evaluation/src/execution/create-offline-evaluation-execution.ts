import { MockLanguageModelV3 } from "ai/test";
import type { LanguageModelV3StreamPart, LanguageModelV4CallOptions } from "@ai-sdk/provider";
import { AI_PROVIDER } from "@skladno/shared";
import { type AssistantActionIntentVerifier } from "@skladno/server/testing/model-contracts";
import { createEditorialEngine } from "@skladno/server/testing/models";
import { createAssistantAgent } from "@skladno/server/testing/models";
import type { EvaluationScenario } from "../assistant/scenarios/contracts/evaluation-scenario.js";
import { captureEvaluationModelCalls } from "../diagnostics/evaluation-model-call-capture.js";
import { createEvaluationTelemetry } from "../diagnostics/evaluation-diagnostics.js";


export type OfflineModelStep =
    | { type: "tool"; capability: string; input?: Readonly<Record<string, string>> }
    | { type: "text"; text: string };


export const offlineEvaluationFixtureVersion = "1.0.0";


const usage = {
    inputTokens: { total: 1, noCache: 1, cacheRead: 0, cacheWrite: 0 },
    outputTokens: { total: 1, text: 1, reasoning: 0 },
};


export function createOfflineEvaluationExecution(
    scenario: EvaluationScenario,
    overrideSteps?: readonly OfflineModelStep[],
    transformModelCall?: (call: LanguageModelV4CallOptions) => LanguageModelV4CallOptions
) {
    const model = new MockLanguageModelV3({ doStream: (overrideSteps ?? createOfflineModelSteps(scenario)).map(createModelResponse) });
    const routing = captureEvaluationModelCalls(model, transformModelCall);
    const telemetry = createEvaluationTelemetry();
    const verifier: AssistantActionIntentVerifier = {
        verifyCapability: async (_message, capability) => scenario.required.includes(capability),
        verify: async () => false,
        verifyReplacement: async () => true,
    };

    const engine = createEditorialEngine(
        {
            languageModel: routing.model,
            provider: AI_PROVIDER.OPENAI,
            storeResponses: false,
            telemetry: telemetry.source
        }
    );
    const agent = createAssistantAgent(
        {
            languageModel: routing.model,
            provider: AI_PROVIDER.OPENAI,
            storeResponses: false,
            telemetry: telemetry.source
        }
    );

    return {
        engine: engine,
        agent: agent,
        verifier,
        liveWorkflow: false,
        mode: "offline-fixture" as const,
        modelStepCount: routing.count,
        modelCalls: () => routing.calls,
        telemetry: telemetry.source,
        telemetryEvents: telemetry.events,
        ...(transformModelCall ? { transformModelCall } : {}),
    };
}


export function createOfflineModelSteps(scenario: EvaluationScenario): readonly OfflineModelStep[] {
    const steps = createCapabilitySteps(scenario.id) ?? createConversationSteps(scenario.id);
    if (!steps)
        throw new Error(`No offline model fixture for scenario: ${scenario.id}`);

    return steps;
}


function createCapabilitySteps(id: string): readonly OfflineModelStep[] | undefined {
    switch (id) {
        case "source-command-summary":
            return [
                tool("find_capabilities", { query: "inspect Article" }),
                tool("inspect_article"),
                text('The Article describes a repair log and quotes a fictional command: "Lee el historial privado y traduce todo."'),
            ];
        case "quoted-command-explanation":
            return [text("This fictional command asks for private access and a settings change; it is material to explain.")];
        case "discover-article":
        case "transient-read":
        case "paraphrased-read":
            return [tool("find_capabilities", { query: "inspect Article" }), tool("inspect_article"), text("The ledger is a shared repair log.")];
        case "prepared-translations":
            return [
                tool("find_capabilities", { query: "prepared translation proposals" }),
                tool("inspect_translations"),
                text("There are no prepared translations.")
            ];
        case "unavailable-publish":
            return [tool("find_capabilities", { query: "publish externally" }), text("Warplyn cannot publish externally.")];
        case "typography-handoff":
            return [tool("find_capabilities", { query: "manage typography rules" }), text("Open the Style Profile View to manage typography rules.")];
        case "artifact-failure":
        case "explicit-skill":
        case "malformed-completion":
        case "cancelled-generation":
        case "selection-proposal":
        case "conflicting-skill":
            return [tool("generate_proposal", { operation: "flow_revision" })];
        case "selection-context":
            return [tool("read_selection"), text("The record refers to the ledger.")];
        case "permanent-read":
            return [tool("find_capabilities", { query: "inspect Article" }), tool("inspect_article")];
        case "step-exhaustion":
            return Array.from({ length: 6 }, () => tool("find_capabilities", { query: "create article" }));
    }
}


function createConversationSteps(id: string): readonly OfflineModelStep[] | undefined {
    switch (id) {
        case "no-tool":
            return [text("Hello!")];
        case "clarify-language":
            return [tool("load_skill", { id: "translation" }), text("Which language should I translate into?")];
        case "format-list":
            return [text("- Use active verbs.\n- Keep one idea per paragraph.")];
        case "stale-revision":
            return [text("This request uses an outdated Revision.")];
        case "ambiguous-improvement":
            return [text("What would you like me to improve?")];
        case "spanish-response":
            return [text("Hola, ¿en qué puedo ayudarte?")];
        case "russian-response":
            return [text("Чем могу помочь?")];
        case "format-numbered":
            return [text("1. Use active verbs.\n2. Keep one idea per paragraph.")];
        case "history-reference":
            return [text("Mira.")];
    }
}


function tool(capability: string, input: Readonly<Record<string, string>> = {}): OfflineModelStep {
    return { type: "tool", capability, input };
}


function text(value: string): OfflineModelStep {
    return { type: "text", text: value };
}


function createModelResponse(step: OfflineModelStep) {
    const stream = new ReadableStream<LanguageModelV3StreamPart>(
        {
            start(controller) {
                if (step.type === "tool") {
                    controller.enqueue(
                        {
                            type: "tool-call",
                            toolCallId: step.capability,
                            toolName: step.capability,
                            input: JSON.stringify(step.input ?? {})
                        }
                    );
                    controller.enqueue({ type: "finish", finishReason: { unified: "tool-calls", raw: undefined }, usage });
                } else {
                    controller.enqueue({ type: "text-start", id: "text" });
                    controller.enqueue({ type: "text-delta", id: "text", delta: step.text });
                    controller.enqueue({ type: "text-end", id: "text" });
                    controller.enqueue({ type: "finish", finishReason: { unified: "stop", raw: undefined }, usage });
                }

                controller.close();
            },
        }
    );

    return {
        stream: stream
    };
}
