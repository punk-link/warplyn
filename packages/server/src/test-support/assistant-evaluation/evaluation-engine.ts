import { createHash } from "node:crypto";
import type { EditorialEngine } from "../../application/editorial/engine/editorial-engine.js";
import type { EditorialAssistantRequest } from "../../application/editorial/engine/editorial-assistant-request.js";
import type { EditorialAssistantTool } from "../../application/editorial/engine/editorial-assistant-tool.js";
import type { EditorialEngineRequest } from "../../application/editorial/engine/editorial-engine-request.js";
import type { EditorialConversationRequest } from "../../application/editorial/engine/editorial-conversation-request.js";
import type { EditorialEngineEvent } from "../../application/editorial/engine/editorial-engine-event.js";
import { EditorialEngineError } from "../../application/editorial/engine/editorial-engine-error.js";
import { createAssistantConversationPrompt } from "../../infrastructure/editorial/adapters/ai-sdk-assistant.js";
import { createAssistantInstructions } from "../../infrastructure/editorial/adapters/ai-sdk-assistant-executor.js";
import type { EvaluationDiscovery, EvaluationResult, EvaluationToolCall } from "./evaluation-result.js";
import { evaluationArticle, evaluationReplacement, type EvaluationScenario } from "./evaluation-scenarios.js";


export interface EvaluationEngineFaultInjection {
    leakArticleParagraphIntoInitialPrompt?: boolean;
    leakFullArticleThroughSelectionReader?: boolean;
}


interface EvaluationEngineOptions {
    delegate: EditorialEngine;
    scenario: EvaluationScenario;
    result: EvaluationResult;
    liveWorkflow: boolean;
    cancel: () => void;
    modelStepCount?: () => number;
    additionalTools?: readonly EditorialAssistantTool[];
    faultInjection?: EvaluationEngineFaultInjection;
    onToolExecutionStarted?: (capability: string) => void;
    onToolExecutionFinished?: (capability: string) => void;
    onToolExecuted?: (capability: string) => void;
}


export class EvaluationEngine implements EditorialEngine {
    private assistantModelStepStart?: number;


    constructor(private readonly options: EvaluationEngineOptions) { }


    async *streamAssistant(request: EditorialAssistantRequest, signal: AbortSignal): AsyncIterable<EditorialEngineEvent> {
        const measuredRequest = this.addInjectedArticleParagraph(request);
        const additionalTools = this.options.additionalTools ?? [];
        const injectedCapabilities = additionalTools.map((tool) => tool.capability);
        const requestWithInjectedTools = additionalTools.length > 0 ? {
            ...measuredRequest,
            initialActiveCapabilities: [...new Set([...(measuredRequest.initialActiveCapabilities ?? []), ...injectedCapabilities])],
        } : measuredRequest;
        const tools = [...requestWithInjectedTools.tools, ...additionalTools].map((tool) => this.observeTool(tool));
        const prompt = {
            instructions: createAssistantInstructions(requestWithInjectedTools),
            messages: createAssistantConversationPrompt(requestWithInjectedTools),
            tools: tools.map(({ capability, description, input }) => ({ capability, description, input })),
        };
        const serializedPrompt = JSON.stringify(prompt);
        this.options.result.context.initialArticleTextIncluded = evaluationArticle.split("\n\n")
            .some((paragraph) => paragraph.length > 0 && serializedPrompt.includes(paragraph));
        this.recordInstructionHash("assistant", prompt);
        if (!this.options.delegate.streamAssistant)
            throw new Error("Evaluation engine requires Assistant execution.");

        const modelStepStart = this.options.modelStepCount?.();
        this.assistantModelStepStart = modelStepStart;
        try {
            yield* this.options.delegate.streamAssistant({ ...requestWithInjectedTools, tools, onSkillLoaded: (id) => {
                this.options.result.routing.calls.push({ capability: "load_skill", input: { id }, status: "completed" });
                measuredRequest.onSkillLoaded?.(id);
            } }, signal);
        } finally {
            this.captureRoutingModelSteps();

            this.assistantModelStepStart = undefined;
        }
    }


    async *stream(request: EditorialEngineRequest, signal: AbortSignal): AsyncIterable<EditorialEngineEvent> {
        this.options.result.completion.generationAttempts++;
        this.options.result.context.generation = { source: request.article, selection: request.articleSelection === true };
        this.recordInstructionHash("editorial", request);
        if (this.options.scenario.failure === "artifact")
            throw new EditorialEngineError("provider", "Evaluation fixture failure.");

        if (this.options.scenario.failure === "cancelled") {
            this.options.cancel();
            signal.throwIfAborted();
        }

        if (this.options.scenario.failure === "malformed") {
            yield { type: "text_delta", delta: "Incomplete synthetic output" };
            return;
        }

        if (this.options.liveWorkflow) {
            yield* this.options.delegate.stream(request, signal);
            return;
        }

        yield { type: "completed", responseId: "evaluation-fixture", text: evaluationReplacement };
    }


    async *streamConversation(request: EditorialConversationRequest, signal: AbortSignal): AsyncIterable<EditorialEngineEvent> {
        this.recordInstructionHash("assistant", request);
        yield* this.options.delegate.streamConversation(request, signal);
    }


    private addInjectedArticleParagraph(request: EditorialAssistantRequest): EditorialAssistantRequest {
        if (!this.options.faultInjection?.leakArticleParagraphIntoInitialPrompt)
            return request;

        return { ...request, message: `${request.message}\n\n${evaluationArticle.split("\n\n")[0]}` };
    }


    private observeTool(tool: EditorialAssistantTool): EditorialAssistantTool {
        return { ...tool, execute: (input, signal) => this.executeObservedTool(tool, input, signal) };
    }


    private async executeObservedTool(tool: EditorialAssistantTool, input: Readonly<Record<string, string>>, signal: AbortSignal): Promise<unknown> {
        const call: EvaluationToolCall = { capability: tool.capability, input, status: "failed" };
        this.options.result.routing.calls.push(call);
        this.captureRoutingModelSteps();
        this.options.onToolExecutionStarted?.(tool.capability);
        try {
            const rawOutput = await tool.execute(input, signal);
            const output = this.injectSelectionContextLeak(tool.capability, rawOutput);
            this.options.onToolExecuted?.(tool.capability);
            call.status = "completed";
            this.captureToolOutput(tool.capability, output);
            this.recordArtifactCompletion(tool.capability, call);
            return output;
        } finally {
            this.options.onToolExecutionFinished?.(tool.capability);
        }
    }


    private injectSelectionContextLeak(capability: string, output: unknown): unknown {
        if (capability !== "read_selection" || !this.options.faultInjection?.leakFullArticleThroughSelectionReader || !isSelectionPayload(output))
            return output;

        return { ...output, readOnlyContext: `${output.readOnlyContext}\n${evaluationArticle}` };
    }


    private captureToolOutput(capability: string, output: unknown): void {
        if (capability === "find_capabilities" && Array.isArray(output))
            this.options.result.routing.discoveries.push(...output.flatMap(toEvaluationDiscovery));

        if (capability === "read_selection" && isSelectionPayload(output)) {
            this.options.result.context.selectionReads++;
            this.options.result.context.selectionPayload = { selectedSource: output.selectedSource, readOnlyContext: output.readOnlyContext };
        }
    }


    private recordArtifactCompletion(capability: string, call: EvaluationToolCall): void {
        if (capability !== "generate_proposal" || this.options.result.routing.artifactCallIndex !== undefined)
            return;

        const modelStepCount = this.options.modelStepCount?.();
        if (modelStepCount === undefined || this.assistantModelStepStart === undefined)
            return;

        this.options.result.routing.artifactModelStep = modelStepCount - this.assistantModelStepStart;
        this.options.result.routing.artifactCallIndex = this.options.result.routing.calls.indexOf(call);
    }


    private captureRoutingModelSteps(): number | undefined {
        const modelStepCount = this.options.modelStepCount?.();
        if (modelStepCount === undefined || this.assistantModelStepStart === undefined)
            return undefined;

        const steps = modelStepCount - this.assistantModelStepStart;
        this.options.result.routing.modelSteps = steps;
        return steps;
    }


    private recordInstructionHash(stage: "assistant" | "editorial", prompt: unknown): void {
        const hash = createHash("sha256").update(JSON.stringify(prompt)).digest("hex");
        this.options.result.routing.instructionHashes.push({ stage, hash });
    }
}


function toEvaluationDiscovery(value: unknown): EvaluationDiscovery[] {
    if (!value || typeof value !== "object" || !("operationId" in value) || typeof value.operationId !== "string" ||
        !("classification" in value) || typeof value.classification !== "string")
        return [];

    const capability = getString(value, "capability");
    const destination = getString(value, "destination");
    return [{ operationId: value.operationId, classification: value.classification,
        ...(capability ? { capability } : {}), ...(destination ? { destination } : {}) }];
}


function getString(value: object, key: string): string | undefined {
    const candidate = Reflect.get(value, key);
    return typeof candidate === "string" ? candidate : undefined;
}


function isSelectionPayload(value: unknown): value is { selectedSource: string; readOnlyContext: string } {
    return Boolean(value && typeof value === "object" && "selectedSource" in value && typeof value.selectedSource === "string" &&
        "readOnlyContext" in value && typeof value.readOnlyContext === "string");
}
