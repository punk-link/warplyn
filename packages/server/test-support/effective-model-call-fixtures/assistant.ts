import { AI_PROVIDER } from "@skladno/shared";
import { MockLanguageModelV3 } from "ai/test";

import { AiSdkAssistantAgent } from "../../src/infrastructure/assistant/ai-sdk-assistant-agent.js";
import { createOfflineEvaluationExecution } from "@skladno/ai-evaluation/execution/create-offline-evaluation-execution";
import { evaluationScenarios } from "@skladno/ai-evaluation/assistant/evaluation-scenarios";
import { runEvaluationScenario } from "@skladno/ai-evaluation/assistant/run-evaluation-scenario";
import { drain, projectCall, textStream } from "../effective-model-call-fixture-utils.js";


const assistantCapabilityScenarios = ["no-tool", "discover-article", "prepared-translations", "selection-proposal"] as const;


export async function captureAssistantCalls() {
    const routing = await captureAssistantRouting();
    const chat = await captureAssistantChat();
    const capabilityContracts = await captureAssistantCapabilityContracts();

    return { assistantRouting: routing, assistantChat: chat, assistantCapabilityContracts: capabilityContracts };
}


async function captureAssistantRouting() {
    return captureProductionAssistantScenario("selection-proposal");
}


async function captureAssistantChat() {
    const model = new MockLanguageModelV3({ doStream: textStream("Synthetic answer.") });
    const engine = new AiSdkAssistantAgent({ provider: AI_PROVIDER.OPENAI, languageModel: model, storeResponses: false });

    await drain(
        engine.streamConversation(
            {
                message: "Resume esta selección.",
                article: "Synthetic selected passage.",
                scope: "selection",
                selectionContext: { preceding: "Synthetic preceding context.", following: "Synthetic following context." },
                history: [{ role: "author", content: "Earlier synthetic question." }, { role: "assistant", content: "Earlier synthetic answer." }],
            },
            new AbortController().signal
        )
    );

    return model.doStreamCalls.map(projectCall);
}


async function captureAssistantCapabilityContracts() {
    const captures = await Promise.all(assistantCapabilityScenarios.map((scenarioId) => captureProductionAssistantScenario(scenarioId)));
    return Object.fromEntries(assistantCapabilityScenarios.map((scenarioId, index) => [scenarioId, captures[index]]));
}


async function captureProductionAssistantScenario(scenarioId: typeof assistantCapabilityScenarios[number]) {
    const scenario = evaluationScenarios.find((candidate) => candidate.id === scenarioId);
    if (!scenario)
        throw new Error(`Missing production Assistant fixture scenario: ${scenarioId}`);

    const execution = createOfflineEvaluationExecution(scenario);
    await runEvaluationScenario(scenario, { ...execution, signal: AbortSignal.timeout(10_000) });

    return execution.modelCalls?.().map(projectCall) ?? [];
}
