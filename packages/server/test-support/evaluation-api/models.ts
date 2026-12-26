import { AiSdkEditorialEngine } from "#server/infrastructure/editorial/engines/ai-sdk-editorial-engine";
import { AiSdkAssistantAgent } from "#server/infrastructure/assistant/ai-sdk-assistant-agent";
import { AiSdkAssistantActionIntentVerifier } from "#server/infrastructure/assistant/ai-sdk-assistant-action-intent-verifier";
import { ModelExecutionError } from "#server/application/model-execution/errors/model-execution-error";
import type { EditorialEngine } from "#server/application/editorial/engine/ports/editorial-engine";
import type { AssistantAgent } from "#server/application/assistant/agent/ports/assistant-agent";
import type { AssistantActionIntentVerifier } from "#server/application/assistant/agent/ports/assistant-action-intent-verifier";

export { createProviderModel } from "#server/infrastructure/editorial/adapters/providers/provider-model";
export { getSupportingTextProviderOptions } from "#server/infrastructure/model-execution/providers/ai-sdk-provider";


export function createEditorialEngine(options: ConstructorParameters<typeof AiSdkEditorialEngine>[0]): EditorialEngine {
    return new AiSdkEditorialEngine({ ...options, storeResponses: false });
}


export function createAssistantAgent(options: ConstructorParameters<typeof AiSdkAssistantAgent>[0]): AssistantAgent {
    return new AiSdkAssistantAgent({ ...options, storeResponses: false });
}


export function createIntentVerifier(...parameters: ConstructorParameters<typeof AiSdkAssistantActionIntentVerifier>): AssistantActionIntentVerifier {
    return new AiSdkAssistantActionIntentVerifier(...parameters);
}


export function createEvaluationModelError(...parameters: ConstructorParameters<typeof ModelExecutionError>): Error {
    return new ModelExecutionError(...parameters);
}
