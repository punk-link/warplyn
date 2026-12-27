import type { AssistantAgentEvent } from "../agent/events/assistant-agent-event.js";

export type CompletionEvent = Extract<AssistantAgentEvent, { type: "completed" }>;
