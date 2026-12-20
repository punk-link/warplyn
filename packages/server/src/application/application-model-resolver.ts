import type { EditorialEngineResolver } from "./editorial/engine/editorial-engine-resolver.js";
import type { AssistantAgentResolver } from "./assistant/agent/assistant-agent-resolver.js";

export type ApplicationModelResolver = EditorialEngineResolver & Omit<AssistantAgentResolver, "isGenerationConfigured">;
