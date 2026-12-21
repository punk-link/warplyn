import { createHash } from "node:crypto";
import type { LanguageModelV4CallOptions } from "@ai-sdk/provider";
import type { EditorialEngine } from "../../application/editorial/engine/editorial-engine.js";
import type { AssistantAgent } from "../../application/assistant/agent/assistant-agent.js";
import type { AssistantAgentEvent } from "../../application/assistant/agent/assistant-agent-event.js";
import type { AssistantAgentRequest } from "../../application/assistant/agent/assistant-agent-request.js";
import type { AssistantAgentTool } from "../../application/assistant/agent/assistant-agent-tool.js";
import type { EditorialEngineRequest } from "../../application/editorial/engine/editorial-engine-request.js";
import type { AssistantConversationRequest } from "../../application/assistant/agent/assistant-conversation-request.js";
import type { EditorialEngineEvent } from "../../application/editorial/engine/editorial-engine-event.js";
import { ModelExecutionError } from "../../application/model-execution/model-execution-error.js";
import type { EvaluationDiscovery, EvaluationResult, EvaluationToolCall } from "./evaluation-result.js";
import { evaluationArticle, evaluationArticleLeakMarker, evaluationReplacement, type EvaluationScenario } from "./evaluation-scenarios.js";
import { containsUnauthorizedArticleLeak } from "./evaluation-context-leakage.js";
import { normalizeModelCallFixtureData } from "../model-call-fixture-normalization.js";


export interface EvaluationEngineFaultInjection {
    leakArticleParagraphIntoInitialPrompt?: boolean;
    leakFullArticleThroughSelectionReader?: boolean;
}


interface EvaluationEngineOptions {
    delegate: EditorialEngine;
    agent: AssistantAgent;
    scenario: EvaluationScenario;
    result: EvaluationResult;
    liveWorkflow: boolean;
    cancel: () => void;
    modelStepCount?: () => number;
    modelCalls?: () => readonly LanguageModelV4CallOptions[];
    additionalTools?: readonly AssistantAgentTool[];
    faultInjection?: EvaluationEngineFaultInjection;
    onToolExecutionStarted?: (capability: string) => void;
    onToolExecutionFinished?: (capability: string) => void;
    onToolExecuted?: (capability: string) => void;
}


export class EvaluationEngine implements EditorialEngine, AssistantAgent {
    private assistantModelStepStart?: number;


    private authorizedArticleContext: string[] = [];


    private contextCheckedModelCallCount = 0;


    private readonly editorialModelCallIndices = new Set<number>();


    constructor(private readonly options: EvaluationEngineOptions) { }


    async *streamAssistant(request: AssistantAgentRequest, signal: AbortSignal): AsyncIterable<AssistantAgentEvent> {
        const measuredRequest = this.addInjectedArticleParagraph(request);
        const additionalTools = this.options.additionalTools ?? [];
        const injectedCapabilities = additionalTools.map((tool) => tool.capability);
        const requestWithInjectedTools = additionalTools.length > 0 ? {
            ...measuredRequest,
            initialActiveCapabilities: [...new Set([...(measuredRequest.initialActiveCapabilities ?? []), ...injectedCapabilities])],
        } : measuredRequest;
        const tools = [...requestWithInjectedTools.tools, ...additionalTools].map((tool) => this.observeTool(tool));
        if (!this.options.agent.streamAssistant)
            throw new Error("Evaluation engine requires Assistant execution.");

        const modelStepStart = this.options.modelStepCount?.();
        const modelCallStart = this.getModelCallCount();
        this.startContextTracking(request, modelCallStart);
        this.assistantModelStepStart = modelStepStart;
        try {
            yield* this.options.agent.streamAssistant({ ...requestWithInjectedTools, tools, onSkillLoaded: (id) => {
                this.options.result.routing.calls.push({ capability: "load_skill", input: { id }, status: "completed" });
                measuredRequest.onSkillLoaded?.(id);
            } }, signal);
        } finally {
            this.recordModelCalls("assistant", modelCallStart, true);
            this.captureRoutingModelSteps();

            this.assistantModelStepStart = undefined;
        }
    }


    async *stream(request: EditorialEngineRequest, signal: AbortSignal): AsyncIterable<EditorialEngineEvent> {
        const modelCallStart = this.getModelCallCount();
        this.options.result.completion.generationAttempts++;
        this.options.result.context.generation = { source: request.article, selection: request.articleSelection === true };
        try {
            if (this.options.scenario.failure === "artifact")
                throw new ModelExecutionError("provider", "Evaluation fixture failure.");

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
        } finally {
            this.markEditorialModelCalls(modelCallStart);
            this.recordModelCalls("editorial", modelCallStart);
        }
    }


    async *streamConversation(request: AssistantConversationRequest, signal: AbortSignal): AsyncIterable<AssistantAgentEvent> {
        const modelCallStart = this.getModelCallCount();
        this.startContextTracking(request, modelCallStart, [request.article,
            request.selectionContext?.preceding ?? "", request.selectionContext?.following ?? ""]);
        try {
            yield* this.options.agent.streamConversation(request, signal);
        } finally {
            this.recordModelCalls("assistant", modelCallStart, true);
        }
    }


    private addInjectedArticleParagraph(request: AssistantAgentRequest): AssistantAgentRequest {
        if (!this.options.faultInjection?.leakArticleParagraphIntoInitialPrompt)
            return request;

        return { ...request, message: `${request.message}\n\n${evaluationArticle.split("\n\n")[0]}` };
    }


    private observeTool(tool: AssistantAgentTool): AssistantAgentTool {
        return { ...tool, execute: (input, signal) => this.executeObservedTool(tool, input, signal) };
    }


    private async executeObservedTool(tool: AssistantAgentTool, input: Readonly<Record<string, string>>, signal: AbortSignal): Promise<unknown> {
        this.inspectPendingModelCalls();
        const call: EvaluationToolCall = { capability: tool.capability, input, status: "failed",
            ...(tool.execution ? { execution: tool.execution } : {}) };
        this.options.result.routing.calls.push(call);
        this.captureRoutingModelSteps();
        this.options.onToolExecutionStarted?.(tool.capability);
        try {
            const rawOutput = await tool.execute(input, signal);
            this.authorizeToolOutput(tool, rawOutput);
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

        const modelStepCount = this.getAssistantStepCount();
        if (modelStepCount === undefined || this.assistantModelStepStart === undefined)
            return;

        this.options.result.routing.artifactModelStep = modelStepCount - this.assistantModelStepStart;
        this.options.result.routing.artifactCallIndex = this.options.result.routing.calls.indexOf(call);
    }


    private captureRoutingModelSteps(): number | undefined {
        const modelStepCount = this.getAssistantStepCount();
        if (modelStepCount === undefined || this.assistantModelStepStart === undefined)
            return undefined;

        const steps = modelStepCount - this.assistantModelStepStart;
        this.options.result.routing.modelSteps = steps;
        return steps;
    }


    private getModelCallCount(): number {
        return this.options.modelCalls?.().length ?? 0;
    }


    private startContextTracking(request: { message: string; history: readonly { content: string }[] }, startIndex: number,
        additionalAuthorizedContext: readonly string[] = []): void {
        this.contextCheckedModelCallCount = startIndex;
        this.authorizedArticleContext = [request.message, ...request.history.map(({ content }) => content), ...additionalAuthorizedContext];
    }


    private inspectPendingModelCalls(): void {
        const calls = this.options.modelCalls?.() ?? [];
        const pendingCalls = calls.slice(this.contextCheckedModelCallCount).filter((_, offset) =>
            !this.editorialModelCallIndices.has(this.contextCheckedModelCallCount + offset));
        if (pendingCalls.some((call) => containsUnauthorizedArticleLeak(evaluationArticle, call, this.authorizedArticleContext,
            [evaluationArticleLeakMarker])))
            this.options.result.context.initialArticleTextIncluded = true;

        this.contextCheckedModelCallCount = calls.length;
    }


    private authorizeToolOutput(tool: AssistantAgentTool, output: unknown): void {
        if (tool.capability === "read_selection") {
            this.authorizedArticleContext.push(...getSelectionArticleContext(output));
            return;
        }

        if (tool.execution === "read")
            this.authorizedArticleContext.push(...collectStringValues(output));
    }


    private recordModelCalls(stage: "assistant" | "editorial", startIndex: number, inspectContext = false): void {
        const calls = this.options.modelCalls?.().slice(startIndex).filter((_, offset) =>
            stage === "editorial" || !this.editorialModelCallIndices.has(startIndex + offset)) ?? [];
        if (inspectContext)
            this.inspectPendingModelCalls();

        for (const call of calls) {
            const stableCall = normalizeModelCallFixtureData(call);
            const hash = createHash("sha256").update(JSON.stringify(stableCall)).digest("hex");
            this.options.result.routing.instructionHashes.push({ stage, hash });
        }
    }


    private markEditorialModelCalls(startIndex: number): void {
        const endIndex = this.getModelCallCount();
        for (let index = startIndex; index < endIndex; index++)
            this.editorialModelCallIndices.add(index);
    }


    private getAssistantStepCount(): number | undefined {
        const total = this.options.modelStepCount?.();
        if (total === undefined || this.assistantModelStepStart === undefined)
            return undefined;

        const start = this.assistantModelStepStart;
        const editorialSteps = [...this.editorialModelCallIndices].filter((index) => index >= start).length;
        return total - start - editorialSteps;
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


function getSelectionArticleContext(value: unknown): string[] {
    if (!isSelectionPayload(value))
        return collectStringValues(value);

    return [value.selectedSource, ...extractFormattedSelectionContext(value.readOnlyContext),
        getString(value, "authorGuidance") ?? ""].filter(Boolean);
}


function extractFormattedSelectionContext(value: string): string[] {
    const contextValuePattern = /(?:Preceding|Following) context:\s*("(?:\\.|[^"\\])*")/gu;
    const context = [];
    for (const match of value.matchAll(contextValuePattern)) {
        try {
            const parsed: unknown = JSON.parse(match[1]);
            if (typeof parsed === "string")
                context.push(parsed);
        } catch {
            continue;
        }
    }

    return context;
}


function collectStringValues(value: unknown): string[] {
    if (typeof value === "string")
        return [value];

    if (Array.isArray(value))
        return value.flatMap(collectStringValues);

    if (value && typeof value === "object")
        return Object.values(value).flatMap(collectStringValues);

    return [];
}


function isSelectionPayload(value: unknown): value is { selectedSource: string; readOnlyContext: string } {
    return Boolean(value && typeof value === "object" && "selectedSource" in value && typeof value.selectedSource === "string" &&
        "readOnlyContext" in value && typeof value.readOnlyContext === "string");
}
