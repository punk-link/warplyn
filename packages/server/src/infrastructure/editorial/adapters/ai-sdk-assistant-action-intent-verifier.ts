import { generateText, Output, type LanguageModel } from "ai";
import { z } from "zod";
import type { AssistantAuthorizedAction, TelemetryCaptureSource } from "@skladno/shared";

import type { AssistantActionIntentVerifier } from "../../../application/editorial/assistant-action-intent-verifier.js";
import { createAiSdkGenerationOptions, createProviderError, isAcceptedFinish } from "./ai-sdk-provider.js";
import type { SupportingTextProviderOptions } from "./ai-sdk-provider.js";
import { AssistantInstructionSource } from "../../instructions/assistant-instruction-source.js";


const resultSchema = z.object({ authorized: z.boolean() });


export class AiSdkAssistantActionIntentVerifier implements AssistantActionIntentVerifier {
    constructor(
        private readonly model: LanguageModel,
        private readonly providerOptions: SupportingTextProviderOptions = undefined,
        private readonly telemetry?: TelemetryCaptureSource,
        private readonly instructionSource = new AssistantInstructionSource(),
    ) { }


    async verify(message: string, capability: AssistantAuthorizedAction, input: Readonly<Record<string, string>>, signal: AbortSignal,
        history: readonly { role: "author" | "assistant"; content: string }[] = []): Promise<boolean> {
        return this.generateAuthorization({
            stage: "action_intent_verification", signal,
            system: this.instructionSource.renderComposition({ name: "actionIntentVerification" }).text,
            prompt: JSON.stringify({ currentAuthorMessage: message, conversationHistory: history, proposedAction: capability, proposedArguments: input }),
        });
    }


    async verifyReplacement(message: string, source: string, replacement: string, target: "selection" | "article", signal: AbortSignal): Promise<boolean> {
        return this.generateAuthorization({
            stage: "replacement_verification", signal,
            system: this.instructionSource.renderComposition({ name: "replacementVerification" }).text,
            prompt: JSON.stringify({ authorMessage: message, source, replacement, target }),
        });
    }


    private async generateAuthorization({ stage, signal, system, prompt }: { stage: "action_intent_verification" | "replacement_verification"; signal: AbortSignal; system: string; prompt: string }): Promise<boolean> {
        const options = createAiSdkGenerationOptions({ model: this.model, signal, providerOptions: this.providerOptions, stage, telemetry: this.telemetry });
        try {
            const result = await generateText({ ...options, system, prompt, output: Output.object({ schema: resultSchema }) });
            return isAcceptedFinish(result.finishReason) && result.output?.authorized === true;
        } catch (error) {
            options.onError({ error });
            signal.throwIfAborted();
            throw createProviderError(error, false);
        }
    }
}
