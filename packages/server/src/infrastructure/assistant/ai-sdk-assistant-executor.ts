import { isStepCount, ToolLoopAgent, type LanguageModel, type TextStreamPart, type ToolSet } from "ai";
import { randomUUID } from "node:crypto";
import { assistantConversationLimits } from "../../application/assistant/agent/assistant-conversation-limits.js";
import { renderAssistantGuidance } from "./render-assistant-guidance.js";
import type { AiProvider, ModelExecutionPolicy, ReasoningEffort, TelemetryCaptureSource } from "@skladno/shared";

import type { AssistantAgentRequest } from "../../application/assistant/agent/requests/assistant-agent-request.js";
import type { AssistantAgentEvent } from "../../application/assistant/agent/events/assistant-agent-event.js";
import { MODEL_EXECUTION_ERROR } from "../../application/model-execution/errors/model-execution-errors.js";
import { ASSISTANT_AGENT_EVENT } from "../../application/assistant/agent/events/assistant-agent-events.js";
import { ModelExecutionError } from "../../application/model-execution/errors/model-execution-error.js";
import { createAssistantConversationPrompt, getAssistantStepOptions, createAssistantTools } from "./ai-sdk-assistant.js";
import { createAiSdkGenerationOptions,
    getContinuationToken,
    getEditorialProviderOptions,
    isAcceptedFinish,
    createProviderError } from "../model-execution/providers/ai-sdk-provider.js";
import { beginAiStageFailureCapture } from "../../application/telemetry/contracts/ai-failure-category.js";
import { AssistantInstructionSource } from "../instructions/assistant-instruction-source.js";
import { observeAssistantOutcome } from "../../application/assistant/outcomes/assistant-outcome-observation.js";
import { composeModelSystemRules } from "../instructions/compose-model-system-rules.js";


interface AiSdkAssistantExecutorOptions {
    telemetry?: TelemetryCaptureSource;
    languageModel: LanguageModel;
    provider: AiProvider;
    storeResponses: boolean;
    executionPolicy?: ModelExecutionPolicy;
    reasoningEffort?: ReasoningEffort;
    instructionSource?: AssistantInstructionSource;
}


interface AssistantExecutionState {
    skillCapabilities: readonly string[];
    activeCapabilities?: readonly string[];
    failure?: { error: unknown };
    completedArtifact?: string;
}


export function createAssistantInstructions(
    request: Pick<AssistantAgentRequest, "instructions" | "skills" | "interfaceLocale" | "scope">,
    instructionSource = new AssistantInstructionSource(),
): string {
    const availableSkills = request.skills.map((skill) => `${skill.id}: ${skill.name}. ${skill.description}`).join("\n");
    const rendered = instructionSource.renderComposition(
        {
            name: "routing",
            interfaceLocale: request.interfaceLocale ?? "en",
            availableSkills,
            resolvedSkillInstructions: request.instructions.map((guidance) => renderAssistantGuidance(guidance, instructionSource)),
            scope: request.scope,
        }
    ).text;
    return composeModelSystemRules(rendered, instructionSource).map((message) => message.content).join("\n\n");
}


export class AiSdkAssistantExecutor {
    private readonly instructionSource: AssistantInstructionSource;


    constructor(private readonly options: AiSdkAssistantExecutorOptions) {
        this.instructionSource = options.instructionSource ?? new AssistantInstructionSource();
    }


    async *stream(request: AssistantAgentRequest, signal: AbortSignal): AsyncIterable<AssistantAgentEvent> {
        const captureValidationFailure = beginAiStageFailureCapture(this.options.telemetry, "output_validation");
        const state: AssistantExecutionState = {
            skillCapabilities: request.initialActiveCapabilities ?? [],
            activeCapabilities: request.initialActiveCapabilities
        };
        const execute = (capability: string, input: Readonly<Record<string, string>>) => this.executeCapability(request, signal, state, capability, input);
        const loadSkill = (capabilities: readonly string[]) => {
            state.skillCapabilities = [...new Set([...state.skillCapabilities, ...capabilities])];
            state.activeCapabilities = [...new Set([...(state.activeCapabilities ?? []), ...capabilities])];
        };
        const agent = this.createAgent(request, createAssistantTools(request, execute, loadSkill), state, signal);
        const result = await agent.stream({ prompt: createAssistantConversationPrompt(request, this.instructionSource), abortSignal: signal });
        const text = yield* this.consumeModelStream(result.stream, state);
        signal.throwIfAborted();
        const steps = await result.steps;
        const finalStep = await result.finalStep;
        const exhausted = !state.completedArtifact && steps.length >= assistantConversationLimits.maxToolSteps && finalStep.finishReason === "tool-calls";
        if (exhausted)
            observeAssistantOutcome(request.observeOutcome, "step_exhaustion");

        if (exhausted || !isAcceptedFinish(finalStep.finishReason) || !text.trim() && !state.completedArtifact) {
            const error = new ModelExecutionError(MODEL_EXECUTION_ERROR.INCOMPLETE_STREAM, MODEL_EXECUTION_ERROR.INCOMPLETE_STREAM);
            captureValidationFailure(error);

            throw error;
        }

        const token = getContinuationToken(
            {
                provider: this.options.provider,
                storeResponses: this.options.storeResponses,
                metadata: finalStep.providerMetadata
            }
        );
        yield { type: ASSISTANT_AGENT_EVENT.COMPLETED, responseId: randomUUID(), ...(token ? { continuationToken: token } : {}), text };
    }


    private async *consumeModelStream(
        stream: AsyncIterable<TextStreamPart<ToolSet>>,
        state: AssistantExecutionState
    ): AsyncGenerator<AssistantAgentEvent,
        string> {
        let text = "";
        for await (const part of stream) {
            if (part.type === "error")
                state.failure ??= { error: createProviderError(part.error, false) };

            if (part.type === "tool-error")
                state.failure ??= { error: new ModelExecutionError(MODEL_EXECUTION_ERROR.INVALID_OUTPUT, MODEL_EXECUTION_ERROR.INVALID_OUTPUT) };

            if (part.type === "text-delta" && !state.failure) {
                text += part.text;
                yield { type: ASSISTANT_AGENT_EVENT.TEXT_DELTA, delta: part.text };
            }
        }

        if (state.failure)
            throw state.failure.error;

        return text;
    }


    private async executeCapability(
        request: AssistantAgentRequest,
        signal: AbortSignal,
        state: AssistantExecutionState,
        capability: string,
        input: Readonly<Record<string,
            string>>
    ): Promise<unknown> {
        const captureFailure = beginAiStageFailureCapture(this.options.telemetry, "tool_execution");
        if (state.failure)
            throw state.failure.error;

        const candidate = request.tools.find((toolCandidate) => toolCandidate.capability === capability);
        if (!candidate)
            throw new ModelExecutionError(MODEL_EXECUTION_ERROR.INVALID_OUTPUT, MODEL_EXECUTION_ERROR.INVALID_OUTPUT);

        let result: unknown;
        try {
            result = await candidate.execute(input, signal);
        } catch (error) {
            if (!signal.aborted)
                captureFailure(error);

            state.failure ??= { error };
            throw error;
        }

        if (capability === "find_capabilities" && Array.isArray(result))
            this.activateDiscoveredCapabilities(state, result);

        if (candidate.execution === "artifact")
            state.completedArtifact = capability;

        return result;
    }


    private activateDiscoveredCapabilities(state: AssistantExecutionState, result: unknown[]): void {
        const discovered = result.flatMap(
            (item) => item &&
            typeof item === "object" &&
            "capability" in item &&
            typeof item.capability === "string"
                ? [item.capability] : []
        );
        state.activeCapabilities = [...new Set([...state.skillCapabilities, ...discovered])];
    }


    private createAgent(request: AssistantAgentRequest, tools: ToolSet, state: AssistantExecutionState, signal: AbortSignal) {
        const getActiveTools = () => {
            const active = state.activeCapabilities ? [...state.activeCapabilities, "load_skill"] : ["find_capabilities", "load_skill"];
            if (request.tools.some((tool) => tool.capability === "read_selection"))
                active.push("read_selection");

            return active;
        };

        const providerOptions = getEditorialProviderOptions(this.options);
        const generationOptions = createAiSdkGenerationOptions(
            {
                model: this.options.languageModel,
                signal,
                providerOptions,
                stage: "assistant_step",
                telemetry: this.options.telemetry,
                executionPolicy: this.options.executionPolicy,
            }
        );

        return new ToolLoopAgent<never, ToolSet>(
            {
                ...generationOptions,
                instructions: createAssistantInstructions(request, this.instructionSource),
                tools,
                activeTools: getActiveTools(),
                prepareStep: ({ stepNumber }) => {
                    observeAssistantOutcome(request.observeOutcome, "step_started");
                    if (stepNumber === 0 && request.instructions.length === 0)
                        return { activeTools: getActiveTools() };

                    return getAssistantStepOptions(stepNumber, state.activeCapabilities, request.tools.some((tool) => tool.capability === "read_selection"));
                },
                stopWhen: [isStepCount(assistantConversationLimits.maxToolSteps), () => Boolean(state.failure || state.completedArtifact)],
                onStepEnd: (event) => {
                    observeAssistantOutcome(request.observeOutcome, "step_finished");
                    generationOptions.onStepEnd(event);
                },
            }
        );
    }
}
