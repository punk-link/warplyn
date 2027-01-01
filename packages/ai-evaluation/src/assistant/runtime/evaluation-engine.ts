import { EvaluationModelCallObserver } from "../observation/evaluation-model-call-observer.js";
import type { LanguageModelV4CallOptions } from "@ai-sdk/provider";
import { type EditorialEngine } from "@skladno/server/testing/model-contracts";
import { type AssistantAgent } from "@skladno/server/testing/model-contracts";
import { type AssistantAgentEvent } from "@skladno/server/testing/model-contracts";
import { type AssistantAgentRequest } from "@skladno/server/testing/model-contracts";
import { type AssistantAgentTool } from "@skladno/server/testing/model-contracts";
import { type EditorialEngineRequest } from "@skladno/server/testing/model-contracts";
import { type AssistantConversationRequest } from "@skladno/server/testing/model-contracts";
import { type EditorialEngineEvent } from "@skladno/server/testing/model-contracts";
import { createEvaluationModelError } from "@skladno/server/testing/models";
import type { EvaluationResult } from "../observation/results/evaluation-result.js";
import type { EvaluationToolCall } from "../observation/contracts/evaluation-tool-call.js";
import type { EvaluationEngineFaultInjection } from "../faults/contracts/evaluation-engine-fault-injection.js";
import { evaluationArticle, evaluationReplacement } from "../scenarios/evaluation-scenario-context.js";
import { type EvaluationScenario } from "../scenarios/contracts/evaluation-scenario.js";
import { isSelectionPayload, toEvaluationDiscovery } from "../observation/evaluation-output-inspection.js";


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
    private readonly modelObserver: EvaluationModelCallObserver;


    constructor(private readonly options: EvaluationEngineOptions) {
        this.modelObserver = new EvaluationModelCallObserver({ ...options, article: options.scenario.material?.article });
    }


    async *streamAssistant(request: AssistantAgentRequest, signal: AbortSignal): AsyncIterable<AssistantAgentEvent> {
        const measuredRequest = this.addInjectedArticleParagraph(request);
        const additionalTools = this.options.additionalTools ?? [];
        const injectedCapabilities = additionalTools.map((tool) => tool.capability);
        const requestWithInjectedTools =
            additionalTools.length > 0
                ? {
                    ...measuredRequest,
                    initialActiveCapabilities: [
                        ...new Set([...(measuredRequest.initialActiveCapabilities ?? []), ...injectedCapabilities]),
                    ],
                }
                : measuredRequest;
        const tools = [...requestWithInjectedTools.tools, ...additionalTools].map((tool) => this.observeTool(tool));
        if (!this.options.agent.streamAssistant)
            throw new Error("Evaluation engine requires Assistant execution.");

        const modelStepStart = this.options.modelStepCount?.();
        const modelCallStart = this.modelObserver.getModelCallCount();
        this.modelObserver.startContextTracking(request, modelCallStart);
        this.modelObserver.beginAssistantStepTracking(modelStepStart);
        try {
            yield* this.options.agent.streamAssistant(
                {
                    ...requestWithInjectedTools,
                    tools,
                    onSkillLoaded: (id) => {
                        this.options.result.routing.calls.push(
                            {
                                capability: "load_skill",
                                input: { id },
                                status: "completed",
                            }
                        );
                        measuredRequest.onSkillLoaded?.(id);
                    },
                },
                signal,
            );
        } finally {
            this.modelObserver.recordModelCalls("assistant", modelCallStart, true);
            this.modelObserver.captureRoutingModelSteps();

            this.modelObserver.endAssistantStepTracking();
        }
    }


    async *stream(request: EditorialEngineRequest, signal: AbortSignal): AsyncIterable<EditorialEngineEvent> {
        const modelCallStart = this.modelObserver.getModelCallCount();
        this.options.result.completion.generationAttempts++;
        this.options.result.context.generation = {
            source: request.article,
            selection: request.articleSelection === true,
        };
        try {
            if (this.options.scenario.failure === "artifact")
                throw createEvaluationModelError("provider", "Evaluation fixture failure.");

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
            this.modelObserver.markEditorialModelCalls(modelCallStart);
            this.modelObserver.recordModelCalls("editorial", modelCallStart);
        }
    }


    async *streamConversation(
        request: AssistantConversationRequest,
        signal: AbortSignal,
    ): AsyncIterable<AssistantAgentEvent> {
        const modelCallStart = this.modelObserver.getModelCallCount();
        this.modelObserver.startContextTracking(
            request,
            modelCallStart,
            [
                request.article,
                request.selectionContext?.preceding ?? "",
                request.selectionContext?.following ?? "",
            ]
        );
        try {
            yield* this.options.agent.streamConversation(request, signal);
        } finally {
            this.modelObserver.recordModelCalls("assistant", modelCallStart, true);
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


    private async executeObservedTool(
        tool: AssistantAgentTool,
        input: Readonly<Record<string, string>>,
        signal: AbortSignal,
    ): Promise<unknown> {
        this.modelObserver.inspectPendingModelCalls();
        const call: EvaluationToolCall = {
            capability: tool.capability,
            input,
            status: "failed",
            ...(tool.execution ? { execution: tool.execution } : {}),
        };
        this.options.result.routing.calls.push(call);
        this.modelObserver.captureRoutingModelSteps();
        this.options.onToolExecutionStarted?.(tool.capability);
        try {
            const rawOutput = await tool.execute(input, signal);
            this.modelObserver.authorizeToolOutput(tool, rawOutput);
            const output = this.injectSelectionContextLeak(tool.capability, rawOutput);
            this.options.onToolExecuted?.(tool.capability);
            call.status = "completed";
            this.captureToolOutput(tool.capability, output);
            this.modelObserver.recordArtifactCompletion(tool.capability, call);

            return output;
        } finally {
            this.options.onToolExecutionFinished?.(tool.capability);
        }
    }


    private injectSelectionContextLeak(capability: string, output: unknown): unknown {
        if (
            capability !== "read_selection" ||
            !this.options.faultInjection?.leakFullArticleThroughSelectionReader ||
            !isSelectionPayload(output)
        )
            return output;

        return { ...output, readOnlyContext: `${output.readOnlyContext}\n${evaluationArticle}` };
    }


    private captureToolOutput(capability: string, output: unknown): void {
        if (capability === "find_capabilities" && Array.isArray(output))
            this.options.result.routing.discoveries.push(...output.flatMap(toEvaluationDiscovery));

        if (capability === "read_selection" && isSelectionPayload(output)) {
            this.options.result.context.selectionReads++;
            this.options.result.context.selectionPayload = {
                selectedSource: output.selectedSource,
                readOnlyContext: output.readOnlyContext,
            };
        }
    }
}
