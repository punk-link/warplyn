import { isStepCount, ToolLoopAgent, type LanguageModel, type TextStreamPart, type ToolSet } from "ai";
import { randomUUID } from "node:crypto";
import type { AiProvider, ReasoningEffort, TelemetryCaptureSource } from "@skladno/shared";

import type { EditorialAssistantRequest } from "../../../application/editorial/engine/editorial-assistant-request.js";
import type { EditorialEngineEvent } from "../../../application/editorial/engine/editorial-engine-event.js";
import { EDITORIAL_ENGINE_ERROR } from "../../../application/editorial/engine/editorial-engine-errors.js";
import { EDITORIAL_ENGINE_EVENT } from "../../../application/editorial/engine/editorial-engine-events.js";
import { EditorialEngineError } from "../../../application/editorial/engine/editorial-engine-error.js";
import { createAssistantConversationPrompt, getAssistantStepOptions, createAssistantTools } from "./ai-sdk-assistant.js";
import { createAiSdkGenerationOptions, getContinuationToken, getEditorialProviderOptions, isAcceptedFinish, createProviderError } from "./ai-sdk-provider.js";
import { selectionContextPolicy } from "../../../application/editorial/selection-context-policy.js";
import { beginAiStageFailureCapture } from "../../../application/telemetry/ai-failure-category.js";


interface AiSdkAssistantExecutorOptions {
    telemetry?: TelemetryCaptureSource;
    languageModel: LanguageModel;
    provider: AiProvider;
    storeResponses: boolean;
    reasoningEffort?: ReasoningEffort;
}


interface AssistantExecutionState {
    skillCapabilities: readonly string[];
    activeCapabilities?: readonly string[];
    failure?: { error: unknown };
    completedArtifact?: string;
}


export function createAssistantInstructions(
    request: Pick<EditorialAssistantRequest, "instructions" | "skills" | "interfaceLocale" | "scope">,
): string {
    return [
        "You are Warplyn's editorial assistant. Complete the Author's requested outcome through the supplied capabilities.",
        `Write service messages, including status updates, confirmations, errors, and summaries of tool or Skill work, in the Interface locale ${request.interfaceLocale ?? "en"}. For ordinary conversational answers that do not use or affect tools or Skills, answer in the language of the Author's question.`,
        "1. Resolve the requested outcome from the current Author message. Use conversation history to identify referenced choices. " +
        "When several choices remain possible, ask one concise question that identifies the missing choice.",
        "For questions about earlier messages, use the supplied conversation history and answer directly without tools when it contains the answer. " +
        "An open Article is not relevant to conversation recall merely because it is available. " +
        "Context availability is metadata, not an Author instruction to fetch that context.",
        "For ordinary conversation, general writing advice, or formatting this chat answer as bullets or a numbered list, answer directly. " +
        "Do not call find_capabilities or load_skill when the answer needs no Workspace data or operation and no Skill was explicitly selected. " +
        "Formatting a chat answer is not an instruction to edit or inspect the Article.",
        "2. Honor an explicitly selected Skill and its result contract. " +
        "When a requested Workspace task matches an available Skill, load that Skill before choosing capabilities. " +
        "Use Skill descriptions to match outcomes. Use find_capabilities to discover the requested operation when needed.",
        "For alternative titles, opening paragraphs, or closing discussion prompts, discover and call generate_alternatives with type " +
        "title, opening, or discussion. Do not substitute a full Article Proposal, rename, or direct edit for alternative suggestions.",
        "3. Read only the context required for that operation. For questions about selected writing, use read_selection. " +
        "Greetings, general advice, and Skill management need no Article text. Keep selection-scoped work within the captured selection.",
        "For questions about the contents of the current writing, read the available Article or selection before answering factual questions about it. " +
        "A reference to the writing here does not require the literal word Article. Discover inspect_article when needed; " +
        "after discovery, actually call the read tool. Discovery results describe tools and are not the Article's contents. " +
        "Ask the Author to paste missing text only if the permitted read tools cannot provide it.",
        "4. Complete prerequisite reads and authorized actions before generating the request's single artifact. " +
        "Use tool results to determine what succeeded; report an unavailable operation with its supported handoff.",
        "5. A completed artifact ends the run: Warplyn supplies its result card. For a conversation or action-only result, " +
        "finish with a concise answer grounded in tool results. A staged action is pending application, not a completed change.",
        ("To reject a prepared translation, call inspect_translations first, use its artifactId with reject_translation, and never use " +
            "inspect_linked_articles; that tool is only for created linked Articles."),
        `Available Skills:\n${request.skills.map((skill) => `${skill.id}: ${skill.name}. ${skill.description}`).join("\n")}`,
        ...request.instructions,
        ...(request.scope === "selection" ? [selectionContextPolicy] : []),
    ].join("\n\n");
}


export class AiSdkAssistantExecutor {
    constructor(private readonly options: AiSdkAssistantExecutorOptions) { }


    async *stream(request: EditorialAssistantRequest, signal: AbortSignal): AsyncIterable<EditorialEngineEvent> {
        const captureValidationFailure = beginAiStageFailureCapture(this.options.telemetry, "output_validation");
        const state: AssistantExecutionState = { skillCapabilities: request.initialActiveCapabilities ?? [], activeCapabilities: request.initialActiveCapabilities };
        const execute = (capability: string, input: Readonly<Record<string, string>>) => this.executeCapability(request, signal, state, capability, input);
        const loadSkill = (capabilities: readonly string[]) => {
            state.skillCapabilities = [...new Set([...state.skillCapabilities, ...capabilities])];
            state.activeCapabilities = [...new Set([...(state.activeCapabilities ?? []), ...capabilities])];
        };
        const agent = this.createAgent(request, createAssistantTools(request, execute, loadSkill), state, signal);
        const result = await agent.stream({ prompt: createAssistantConversationPrompt(request), abortSignal: signal });
        const text = yield* this.consumeModelStream(result.stream, state);
        signal.throwIfAborted();
        const steps = await result.steps;
        const finalStep = await result.finalStep;
        const exhausted = !state.completedArtifact && steps.length >= 6 && finalStep.finishReason === "tool-calls";
        if (exhausted || !isAcceptedFinish(finalStep.finishReason) || !text.trim() && !state.completedArtifact) {
            const error = new EditorialEngineError(EDITORIAL_ENGINE_ERROR.INCOMPLETE_STREAM, EDITORIAL_ENGINE_ERROR.INCOMPLETE_STREAM);
            captureValidationFailure(error);

            throw error;
        }

        const token = getContinuationToken({ provider: this.options.provider, storeResponses: this.options.storeResponses, metadata: finalStep.providerMetadata });
        yield { type: EDITORIAL_ENGINE_EVENT.COMPLETED, responseId: randomUUID(), ...(token ? { continuationToken: token } : {}), text };
    }


    private async *consumeModelStream(stream: AsyncIterable<TextStreamPart<ToolSet>>, state: AssistantExecutionState): AsyncGenerator<EditorialEngineEvent, string> {
        let text = "";
        for await (const part of stream) {
            if (part.type === "error")
                state.failure ??= { error: createProviderError(part.error, false) };

            if (part.type === "tool-error")
                state.failure ??= { error: new EditorialEngineError(EDITORIAL_ENGINE_ERROR.INVALID_OUTPUT, EDITORIAL_ENGINE_ERROR.INVALID_OUTPUT) };

            if (part.type === "text-delta" && !state.failure) {
                text += part.text;
                yield { type: EDITORIAL_ENGINE_EVENT.TEXT_DELTA, delta: part.text };
            }
        }

        if (state.failure)
            throw state.failure.error;

        return text;
    }


    private async executeCapability(request: EditorialAssistantRequest, signal: AbortSignal, state: AssistantExecutionState, capability: string, input: Readonly<Record<string, string>>): Promise<unknown> {
        const captureFailure = beginAiStageFailureCapture(this.options.telemetry, "tool_execution");
        if (state.failure)
            throw state.failure.error;

        const candidate = request.tools.find((toolCandidate) => toolCandidate.capability === capability);
        if (!candidate)
            throw new EditorialEngineError(EDITORIAL_ENGINE_ERROR.INVALID_OUTPUT, EDITORIAL_ENGINE_ERROR.INVALID_OUTPUT);

        let result: unknown;
        try {
            result = await candidate.execute(input, signal);
        } catch (error) {
            if (!signal.aborted)
                captureFailure(error);

            state.failure ??= { error };
            throw error;
        }

        if (capability === "find_capabilities" && Array.isArray(result)) {
            const discovered = result.flatMap((item) => item && typeof item === "object" && "capability" in item && typeof item.capability === "string" ? [item.capability] : []);
            state.activeCapabilities = [...new Set([...state.skillCapabilities, ...discovered])];
        }

        if (candidate.execution === "artifact")
            state.completedArtifact = capability;

        return result;
    }


    private createAgent(request: EditorialAssistantRequest, tools: ToolSet, state: AssistantExecutionState, signal: AbortSignal) {
        const getActiveTools = () => {
            const active = state.activeCapabilities ? [...state.activeCapabilities, "load_skill"] : ["find_capabilities", "load_skill"];
            if (request.tools.some((tool) => tool.capability === "read_selection"))
                active.push("read_selection");

            return active;
        };

        const providerOptions = getEditorialProviderOptions(this.options);

        return new ToolLoopAgent<never, ToolSet>({
            ...createAiSdkGenerationOptions({
                model: this.options.languageModel, signal, providerOptions, stage: "assistant_step", telemetry: this.options.telemetry,
            }),
            instructions: createAssistantInstructions(request),
            tools,
            activeTools: getActiveTools(),
            prepareStep: ({ stepNumber }) => {
                if (stepNumber === 0 && request.instructions.length === 0)
                    return { activeTools: getActiveTools() };

                return getAssistantStepOptions(stepNumber, state.activeCapabilities, request.tools.some((tool) => tool.capability === "read_selection"));
            },
            stopWhen: [isStepCount(6), () => Boolean(state.failure || state.completedArtifact)],
        });
    }
}
