import type { LanguageModel, ModelMessage as SdkMessage, SystemModelMessage } from "ai";
import type { AiProvider, ModelExecutionPolicy, ReasoningEffort, TelemetryCaptureSource } from "@skladno/shared";
import type { ModelMessage } from "../../../application/model-execution/contracts/model-message.js";
import { createAiSdkGenerationOptions, getEditorialProviderOptions } from "../providers/ai-sdk-provider.js";


export function toModelMessages(messages: SdkMessage[]): ModelMessage[] {
    return messages.map(
        (message) => {
            if (message.role === "tool" || typeof message.content !== "string")
                throw new TypeError("Editorial model context must contain text messages.");

            return { role: message.role, content: message.content };
        }
    );
}


export function prepareModelRequest(
    input: {
        messages: ModelMessage[]; signal: AbortSignal; previousResponseId?: string;
    },
    configuration: {
        languageModel: LanguageModel; provider: AiProvider; storeResponses: boolean;
        reasoningEffort?: ReasoningEffort; telemetry?: TelemetryCaptureSource; executionPolicy?: ModelExecutionPolicy;
    }
) {
    const instructions: SystemModelMessage[] = [];
    const messages: SdkMessage[] = [];
    for (const message of input.messages) {
        if (message.role === "system")
            instructions.push({ role: "system", content: message.content });
        else
            messages.push(message);
    }

    return {
        ...createAiSdkGenerationOptions(
            {
                model: configuration.languageModel,
                telemetry: configuration.telemetry,
                signal: input.signal,
                hadPreviousResponseId: Boolean(input.previousResponseId),
                executionPolicy: configuration.executionPolicy,
                providerOptions: getEditorialProviderOptions({ ...configuration, previousResponseId: input.previousResponseId }),
            }
        ),
        instructions,
        messages,
    };
}
