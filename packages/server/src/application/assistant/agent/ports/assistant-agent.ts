import type { AssistantAgentRequest } from "../requests/assistant-agent-request.js";
import type { AssistantConversationRequest } from "../requests/assistant-conversation-request.js";
import type { AssistantAgentEvent } from "../events/assistant-agent-event.js";


export interface AssistantAgent {
    readonly continuationScope?: { connectionId: string; provider: import("@skladno/shared").AiProvider; model: string };
    streamConversation(request: AssistantConversationRequest, signal: AbortSignal): AsyncIterable<AssistantAgentEvent>;
    streamAssistant?(request: AssistantAgentRequest, signal: AbortSignal): AsyncIterable<AssistantAgentEvent>;
}
