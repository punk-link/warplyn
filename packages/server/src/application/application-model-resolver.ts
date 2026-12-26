import type { EditorialEngineResolver } from "./editorial/engine/ports/editorial-engine-resolver.js";
import type { AssistantAgentResolver } from "./assistant/agent/ports/assistant-agent-resolver.js";

export type ApplicationModelResolver = EditorialEngineResolver & Omit<AssistantAgentResolver, "isGenerationConfigured">;
