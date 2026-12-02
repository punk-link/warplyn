import type { EditorialEngine } from "../../application/editorial/engine/editorial-engine.js";
import type { EditorialAssistantRequest } from "../../application/editorial/engine/editorial-assistant-request.js";
import type { EditorialEngineRequest } from "../../application/editorial/engine/editorial-engine-request.js";
import type { EditorialConversationRequest } from "../../application/editorial/engine/editorial-conversation-request.js";
import type { EditorialEngineEvent } from "../../application/editorial/engine/editorial-engine-event.js";
import { EditorialEngineError } from "../../application/editorial/engine/editorial-engine-error.js";
import type { EvaluationResult } from "./evaluation-result.js";
import { evaluationReplacement, type EvaluationScenario } from "./evaluation-scenarios.js";


export class EvaluationEngine implements EditorialEngine {
    constructor(private readonly delegate: EditorialEngine, private readonly scenario: EvaluationScenario,
        private readonly result: EvaluationResult, private readonly liveWorkflow: boolean,
        private readonly cancel: () => void = () => undefined) { }


    async *streamAssistant(request: EditorialAssistantRequest, signal: AbortSignal): AsyncIterable<EditorialEngineEvent> {
        const tools = request.tools.map((tool) => ({ ...tool, execute: async (input: Readonly<Record<string, string>>, toolSignal: AbortSignal) => {
            const call: EvaluationResult["calls"][number] = { capability: tool.capability, input, status: "failed" };
            this.result.calls.push(call);
            const output = await tool.execute(input, toolSignal);
            call.status = "completed";
            if (tool.capability === "find_capabilities" && Array.isArray(output))
                for (const item of output) {
                    if (item && typeof item === "object" && "capability" in item && typeof item.capability === "string")
                        this.result.discovered.push(item.capability);
                }

            return output;
        } }));
        if (!this.delegate.streamAssistant)
            throw new Error("Evaluation engine requires Assistant execution.");

        yield* this.delegate.streamAssistant({ ...request, tools, onSkillLoaded: (id) => {
            this.result.calls.push({ capability: "load_skill", input: { id }, status: "completed" });
            request.onSkillLoaded?.(id);
        } }, signal);
    }


    async *stream(request: EditorialEngineRequest, signal: AbortSignal): AsyncIterable<EditorialEngineEvent> {
        this.result.generations++;
        this.result.generation = { source: request.article, selection: request.articleSelection === true };
        if (this.scenario.failure === "artifact")
            throw new EditorialEngineError("provider", "Evaluation fixture failure.");

        if (this.scenario.failure === "cancelled") {
            this.cancel();
            signal.throwIfAborted();
        }

        if (this.scenario.failure === "malformed") {
            yield { type: "text_delta", delta: "Incomplete synthetic output" };
            return;
        }

        if (this.liveWorkflow) {
            yield* this.delegate.stream(request, signal);
            return;
        }

        yield { type: "completed", responseId: "evaluation-fixture", text: evaluationReplacement };
    }


    async *streamConversation(request: EditorialConversationRequest, signal: AbortSignal): AsyncIterable<EditorialEngineEvent> {
        yield* this.delegate.streamConversation(request, signal);
    }
}
