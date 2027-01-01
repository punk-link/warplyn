import type { LanguageModel } from "ai";
import { assistantConversationLimits } from "../../application/assistant/agent/assistant-conversation-limits.js";
import { z } from "zod";
import {
    defaultModelExecutionPolicy, normalizeWritingLanguage, type AssistantAuthorizedAction, type ModelExecutionPolicy, type TelemetryCaptureSource,
} from "@skladno/shared";

import type { AssistantActionIntentVerifier } from "../../application/assistant/agent/ports/assistant-action-intent-verifier.js";
import { createAiSdkGenerationOptions, createProviderError, isAcceptedFinish } from "../model-execution/providers/ai-sdk-provider.js";
import type { SupportingTextProviderOptions } from "../model-execution/providers/ai-sdk-provider.js";
import { AssistantInstructionSource } from "../instructions/assistant-instruction-source.js";
import { AiSdkStructuredModelExecutor } from "../model-execution/invocation/ai-sdk-structured-model-executor.js";


const resultSchema = z.object({ authorized: z.boolean() });
const capabilityResultSchema = z.object(
    {
        authorized: z.boolean(),
        arguments: z.array(z.object({ name: z.enum(["operation", "targetLanguage", "type", "skillId"]), value: z.string() }))
            .max(assistantConversationLimits.maxIntentArguments),
    }
);


function getCapabilityIntentArguments(capability: string, input: Readonly<Record<string, string>>): Readonly<Record<string, string>> {
    if (capability === "inspect_proposal_summary" || capability === "generate_finding_corrections")
        return {};

    return input;
}


function matchesArgument(key: string, value: string, authorized: string | undefined): boolean {
    if (key !== "targetLanguage" || !authorized)
        return value === authorized;

    const language = normalizeWritingLanguage(value);
    return language ? language === normalizeWritingLanguage(authorized) : value === authorized;
}


export class AiSdkAssistantActionIntentVerifier implements AssistantActionIntentVerifier {
    constructor(
        private readonly model: LanguageModel,
        private readonly providerOptions: SupportingTextProviderOptions = undefined,
        private readonly telemetry?: TelemetryCaptureSource,
        private readonly instructionSource = new AssistantInstructionSource(),
        private readonly executionPolicy: ModelExecutionPolicy = defaultModelExecutionPolicy,
    ) { }


    async verify(
        message: string,
        capability: AssistantAuthorizedAction,
        input: Readonly<Record<string, string>>,
        signal: AbortSignal,
        history: readonly { role: "author" | "assistant"; content: string }[] = []
    ): Promise<boolean> {
        return this.generateAuthorization(
            {
                stage: "action_intent_verification",
                signal,
                system: this.instructionSource.renderComposition({ name: "actionIntentVerification" }).text,
                prompt: JSON.stringify({ currentAuthorMessage: message, conversationHistory: history, proposedAction: capability, proposedArguments: input }),
            }
        );
    }


    async verifyReplacement(message: string, source: string, replacement: string, target: "selection" | "article", signal: AbortSignal): Promise<boolean> {
        return this.generateAuthorization(
            {
                stage: "replacement_verification",
                signal,
                system: this.instructionSource.renderComposition({ name: "replacementVerification" }).text,
                prompt: JSON.stringify({ authorMessage: message, source, replacement, target }),
            }
        );
    }


    async verifyCapability(
        message: string,
        capability: string,
        input: Readonly<Record<string, string>>,
        signal: AbortSignal,
        history: readonly { role: "author" | "assistant"; content: string }[] = [],
        identity?: { skillId: string; name: string },
    ): Promise<boolean> {
        const executor = new AiSdkStructuredModelExecutor(
            this.model,
            this.providerOptions,
            { stage: "action_intent_verification", telemetry: this.telemetry },
            this.executionPolicy
        );
        const system = this.instructionSource.render("assistant.capability-intent", {}).text;
        const expectedArguments = getCapabilityIntentArguments(capability, input);
        const prompt = JSON.stringify(
            {
                currentAuthorMessage: message,
                conversationHistory: history,
                proposedCapability: capability,
                argumentNames: Object.keys(expectedArguments),
                ...(identity ? { applicationOwnedSkillIdentity: identity } : {}),
            }
        );
        try {
            const result = await executor.generate({ signal, system, prompt, schema: capabilityResultSchema });
            if (!isAcceptedFinish(result.finishReason) || result.output?.authorized !== true)
                return false;

            const authorizedArguments = Object.fromEntries(result.output.arguments.map(({ name, value }) => [name, value]));

            return Object.keys(expectedArguments).length === result.output.arguments.length &&
                Object.entries(expectedArguments).every(([key, value]) => matchesArgument(key, value, authorizedArguments[key]));
        } catch (error) {
            signal.throwIfAborted();
            throw createProviderError(error, false);
        }
    }


    private async generateAuthorization(
        { stage,
            signal,
            system,
            prompt }: { stage: "action_intent_verification" | "replacement_verification"; signal: AbortSignal; system: string; prompt: string }
    ): Promise<boolean> {
        const options = createAiSdkGenerationOptions(
            {
                model: this.model,
                signal,
                providerOptions: this.providerOptions,
                stage,
                telemetry: this.telemetry,
                executionPolicy: this.executionPolicy,
                streaming: false
            }
        );
        try {
            const executor = new AiSdkStructuredModelExecutor(this.model, this.providerOptions, { stage, telemetry: this.telemetry }, this.executionPolicy);
            const result = await executor.generate({ signal, system, prompt, schema: resultSchema });
            return isAcceptedFinish(result.finishReason) && result.output?.authorized === true;
        } catch (error) {
            options.onError({ error });
            signal.throwIfAborted();
            throw createProviderError(error, false);
        }
    }
}
