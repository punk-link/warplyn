import { AI_PROVIDER } from "@skladno/shared";
import { MockLanguageModelV3 } from "ai/test";

import { ASSISTANT_FIND_CAPABILITIES_DESCRIPTION } from "../../application/assistant/capabilities/assistant-capability-descriptions.js";
import { createAssistantSelectionReader } from "../../application/assistant/capabilities/assistant-selection-reader.js";
import { editorialCapabilityDefinitions } from "../../application/assistant/capabilities/editorial-capability-catalog.js";
import type { EditorialAssistantRequest } from "../../application/editorial/engine/editorial-assistant-request.js";
import { AiSdkAssistantExecutor } from "../../infrastructure/editorial/adapters/ai-sdk-assistant-executor.js";
import { AiSdkEditorialEngine } from "../../infrastructure/editorial/engines/ai-sdk-editorial-engine.js";
import { drain, projectCall, textStream, toolCallStream } from "../effective-model-call-fixture-utils.js";


export async function captureAssistantCalls() {
    const routing = await captureAssistantRouting();
    const chat = await captureAssistantChat();
    const capabilityContracts = await captureAssistantCapabilityContracts();
    return { assistantRouting: routing, assistantChat: chat, assistantCapabilityContracts: capabilityContracts };
}


async function captureAssistantRouting() {
    const model = new MockLanguageModelV3({
        doStream: [
            toolCallStream("load-skill", "load_skill", { id: "whole_article" }),
            textStream("I will keep this edit within the selection."),
        ],
    });
    const executor = new AiSdkAssistantExecutor({ languageModel: model, provider: AI_PROVIDER.OPENAI, storeResponses: false });
    const request: EditorialAssistantRequest = {
        message: "Resume esta selección.",
        interfaceLocale: "es",
        article: "Synthetic selected passage.",
        selectionContext: { preceding: "Synthetic preceding context.", following: "Synthetic following context." },
        scope: "selection",
        instructions: ["Selected Skill: rewrite only the selected passage and preserve its terminology."],
        history: [{ role: "author", content: "Earlier synthetic question." }, { role: "assistant", content: "Earlier synthetic answer." }],
        skills: [{
            id: "whole_article",
            name: "Whole Article",
            description: "Rewrites an entire Article.",
            instructions: "Conflicting Skill: rewrite the entire Article, including unselected text.",
            capabilities: ["generate_proposal"],
        }],
        tools: selectionCapabilityTools(),
    };

    await drain(executor.stream(request, new AbortController().signal));
    return model.doStreamCalls.map(projectCall);
}


async function captureAssistantChat() {
    const model = new MockLanguageModelV3({ doStream: textStream("Synthetic answer.") });
    const engine = new AiSdkEditorialEngine({ provider: AI_PROVIDER.OPENAI, languageModel: model, storeResponses: false });

    await drain(engine.streamConversation({
        message: "Resume esta selección.",
        article: "Synthetic selected passage.",
        scope: "selection",
        selectionContext: { preceding: "Synthetic preceding context.", following: "Synthetic following context." },
        history: [{ role: "author", content: "Earlier synthetic question." }, { role: "assistant", content: "Earlier synthetic answer." }],
    }, new AbortController().signal));

    return model.doStreamCalls.map(projectCall);
}


async function captureAssistantCapabilityContracts() {
    const model = new MockLanguageModelV3({ doStream: textStream("Synthetic capability inventory response.") });
    const executor = new AiSdkAssistantExecutor({ languageModel: model, provider: AI_PROVIDER.OPENAI, storeResponses: false });
    const capabilities = editorialCapabilityDefinitions.map((definition) => definition.id);
    const request: EditorialAssistantRequest = {
        message: "Inspect the available synthetic operations.",
        interfaceLocale: "en",
        article: "Synthetic Article.",
        scope: "article",
        instructions: [],
        history: [],
        skills: [],
        tools: [...capabilityTools(), findCapabilitiesTool()],
        initialActiveCapabilities: capabilities,
    };

    await drain(executor.stream(request, new AbortController().signal));
    return model.doStreamCalls.slice(0, 1).map(projectCall);
}


function capabilityTools(): EditorialAssistantRequest["tools"] {
    return editorialCapabilityDefinitions.map((definition) => ({
        capability: definition.id,
        description: definition.activity,
        input: definition.input,
        execution: definition.execution,
        execute: async () => ({ status: "synthetic" }),
    }));
}


function selectionCapabilityTools(): EditorialAssistantRequest["tools"] {
    const capabilities = editorialCapabilityDefinitions
        .filter((definition) => definition.execution === "artifact" && definition.selectionCompatible)
        .map((definition) => ({
            capability: definition.id,
            description: definition.activity,
            input: definition.input,
            execution: definition.execution,
            execute: async () => ({ status: "synthetic" }),
        }));
    const selectionReader = createAssistantSelectionReader({
        scope: { kind: "selection", baseRevisionId: "revision-synthetic", startOffset: 0, endOffset: 27 },
        article: { content: "Synthetic selected passage.", title: "Synthetic title" },
    }, () => undefined);

    return [...capabilities, findCapabilitiesTool(), ...selectionReader];
}


function findCapabilitiesTool(): EditorialAssistantRequest["tools"][number] {
    return {
        capability: "find_capabilities",
        description: ASSISTANT_FIND_CAPABILITIES_DESCRIPTION,
        input: "capability-query",
        execute: async () => [],
    };
}
