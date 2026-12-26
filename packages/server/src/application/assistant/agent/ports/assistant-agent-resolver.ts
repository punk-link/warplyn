import type { EditorialOperation } from "@skladno/shared";
import type { AssistantAgent } from "./assistant-agent.js";
import type { AssistantActionIntentVerifier } from "./assistant-action-intent-verifier.js";


export interface AssistantAgentResolver {
    isGenerationConfigured(operation: EditorialOperation, skillId?: string): boolean;
    resolveAssistant?(operation?: EditorialOperation, skillId?: string): AssistantAgent | undefined;
    resolveAssistantActionIntentVerifier?(): AssistantActionIntentVerifier | undefined;
}
