import type { AssistantAgentEvent } from "../agent/assistant-agent-event.js";

export type CompletionEvent = Extract<AssistantAgentEvent, { type: "completed" }>;
