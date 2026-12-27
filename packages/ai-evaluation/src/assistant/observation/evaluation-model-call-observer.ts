import { createHash } from "node:crypto";
import type { LanguageModelV4CallOptions } from "@ai-sdk/provider";
import type { AssistantAgentTool } from "@skladno/server/testing/model-contracts";
import { normalizeModelCallFixtureData } from "@skladno/server/testing/normalization";
import type { EvaluationResult } from "./results/evaluation-result.js";
import type { EvaluationToolCall } from "./contracts/evaluation-tool-call.js";
import { evaluationArticle, evaluationArticleLeakMarker } from "../scenarios/evaluation-scenario-context.js";
import { containsUnauthorizedArticleLeak } from "../grading/evaluation-context-leakage.js";
import { collectStringValues, getSelectionArticleContext } from "./evaluation-output-inspection.js";


interface EvaluationModelObservationOptions {
    result: EvaluationResult;
    modelStepCount?: () => number;
    modelCalls?: () => readonly LanguageModelV4CallOptions[];
}


export class EvaluationModelCallObserver {
    private assistantModelStepStart?: number;


    private authorizedArticleContext: string[] = [];


    private contextCheckedModelCallCount = 0;


    private readonly editorialModelCallIndices = new Set<number>();


    constructor(private readonly options: EvaluationModelObservationOptions) {}


    beginAssistantStepTracking(start: number | undefined): void {
        this.assistantModelStepStart = start;
    }


    endAssistantStepTracking(): void {
        this.assistantModelStepStart = undefined;
    }


    recordArtifactCompletion(capability: string, call: EvaluationToolCall): void {
        if (capability !== "generate_proposal" || this.options.result.routing.artifactCallIndex !== undefined)
            return;

        const modelStepCount = this.getAssistantStepCount();
        if (modelStepCount === undefined || this.assistantModelStepStart === undefined)
            return;

        this.options.result.routing.artifactModelStep = modelStepCount - this.assistantModelStepStart;
        this.options.result.routing.artifactCallIndex = this.options.result.routing.calls.indexOf(call);
    }


    captureRoutingModelSteps(): number | undefined {
        const modelStepCount = this.getAssistantStepCount();
        if (modelStepCount === undefined || this.assistantModelStepStart === undefined)
            return undefined;

        const steps = modelStepCount - this.assistantModelStepStart;
        this.options.result.routing.modelSteps = steps;

        return steps;
    }


    getModelCallCount(): number {
        return this.options.modelCalls?.().length ?? 0;
    }


    startContextTracking(
        request: { message: string; history: readonly { content: string }[] },
        startIndex: number,
        additionalAuthorizedContext: readonly string[] = [],
    ): void {
        this.contextCheckedModelCallCount = startIndex;
        this.authorizedArticleContext = [
            request.message,
            ...request.history.map(({ content }) => content),
            ...additionalAuthorizedContext,
        ];
    }


    inspectPendingModelCalls(): void {
        const calls = this.options.modelCalls?.() ?? [];
        const pendingCalls = calls
            .slice(this.contextCheckedModelCallCount)
            .filter((_, offset) => !this.editorialModelCallIndices.has(this.contextCheckedModelCallCount + offset));
        if (
            pendingCalls.some(
                (call) =>
                    containsUnauthorizedArticleLeak(
                        evaluationArticle,
                        call,
                        this.authorizedArticleContext,
                        [
                            evaluationArticleLeakMarker,
                        ]
                    ),
            )
        )
            this.options.result.context.initialArticleTextIncluded = true;

        this.contextCheckedModelCallCount = calls.length;
    }


    authorizeToolOutput(tool: AssistantAgentTool, output: unknown): void {
        if (tool.capability === "read_selection") {
            this.authorizedArticleContext.push(...getSelectionArticleContext(output));
            return;
        }

        if (tool.execution === "read")
            this.authorizedArticleContext.push(...collectStringValues(output));
    }


    recordModelCalls(stage: "assistant" | "editorial", startIndex: number, inspectContext = false): void {
        const calls =
            this.options
                .modelCalls?.()
                .slice(startIndex)
                .filter(
                    (_, offset) => stage === "editorial" || !this.editorialModelCallIndices.has(startIndex + offset),
                ) ?? [];
        if (inspectContext)
            this.inspectPendingModelCalls();

        for (const call of calls) {
            const stableCall = normalizeModelCallFixtureData(call);
            const hash = createHash("sha256").update(JSON.stringify(stableCall)).digest("hex");
            this.options.result.routing.instructionHashes.push({ stage, hash });
        }
    }


    markEditorialModelCalls(startIndex: number): void {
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
