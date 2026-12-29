import type { AssistantAgentRequest } from "../../../../src/application/assistant/agent/requests/assistant-agent-request.js";
import type { AssistantAgentEvent } from "../../../../src/application/assistant/agent/events/assistant-agent-event.js";
import type { ApplicationServices } from "../../../../src/application/application-services.js";
import type { LanguageModelV3StreamPart } from "@ai-sdk/provider";
import { convertArrayToReadableStream, MockLanguageModelV3 } from "ai/test";
import { AI_PROVIDER, type TelemetryCaptureSource } from "@skladno/shared";
import { AiSdkAssistantExecutor } from "../../../../src/infrastructure/assistant/ai-sdk-assistant-executor.js";
import { CapabilityFixtureEngine } from "../editorial-integration.test-utils.js";


export function outcomeEngine(streamAssistant: (request: AssistantAgentRequest, signal: AbortSignal) => AsyncIterable<AssistantAgentEvent>) {
    const fixture = new CapabilityFixtureEngine([{ type: "completed", responseId: "PRIVATE-provider-id", text: "Synthetic revision." }]);
    return {
        stream: fixture.stream.bind(fixture),
        streamConversation: fixture.streamConversation.bind(fixture),
        streamAssistant,
    };
}


export function prepareOutcomeRequest(services: ApplicationServices, explicitSkillId?: string) {
    const article = services.articles.createArticle({ title: "PRIVATE-title", content: "PRIVATE-Article-content" });
    return services.assistant.prepare(
        {
            kind: "new",
            requestId: "PRIVATE-request-id",
            articleId: article.id,
            authorMessage: "PRIVATE-author-prompt",
            explicitSkillId,
            scope: { kind: "article", baseRevisionId: article.currentRevisionId },
        }
    );
}


export async function consumeOutcomes(
    services: ApplicationServices,
    request: ReturnType<typeof prepareOutcomeRequest>,
    signal = new AbortController().signal,
) {
    const events = [];
    for await (const event of services.assistant.stream(request, signal))
        events.push(event);

    return events;
}


export function discoveryLoopEngine(completed = false, telemetry?: TelemetryCaptureSource) {
    const model = new MockLanguageModelV3(
        {
            doStream: async () => ({ stream: convertArrayToReadableStream(discoveryStepParts(completed)) }),
        }
    );
    const executor = new AiSdkAssistantExecutor({ languageModel: model, provider: AI_PROVIDER.OPENAI, storeResponses: false, telemetry });
    return { model, engine: outcomeEngine(executor.stream.bind(executor)) };
}


function discoveryStepParts(completed: boolean): LanguageModelV3StreamPart[] {
    if (completed)
        return [
            { type: "text-start", id: "text" },
            { type: "text-delta", id: "text", delta: "Synthetic reply." },
            { type: "text-end", id: "text" },
            finishStep("stop"),
        ];

    return [
        {
            type: "tool-call",
            toolCallId: "PRIVATE-tool-id",
            toolName: "find_capabilities",
            input: '{"query":"zzzzzzzzzz"}',
        },
        finishStep("tool-calls"),
    ];
}


function finishStep(reason: "stop" | "tool-calls"): LanguageModelV3StreamPart {
    return {
        type: "finish",
        finishReason: { unified: reason, raw: "PRIVATE-provider-data" },
        usage: {
            inputTokens: { total: 1, noCache: 1, cacheRead: 0, cacheWrite: 0 },
            outputTokens: { total: 1, text: 1, reasoning: 0 },
        },
    };
}
