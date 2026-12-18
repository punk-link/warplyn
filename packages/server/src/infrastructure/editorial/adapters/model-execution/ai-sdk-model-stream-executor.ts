import { streamText } from "ai";
import type { PreparedModelRequest } from "./prepared-model-request.js";
import type { ModelStreamExecutor, ModelStreamEvent } from "../../../../application/model-execution/model-stream-executor.js";


/** Compatibility adapter: prepared SDK requests stay inside infrastructure. */
export class AiSdkModelStreamExecutor implements ModelStreamExecutor {
    constructor(private readonly options: PreparedModelRequest,
        private readonly continuation: (metadata: unknown) => string | undefined) { }


    async *stream(signal: AbortSignal): AsyncIterable<ModelStreamEvent> {
        const result = streamText({ ...this.options, abortSignal: signal });
        let finishReason: string | undefined;
        for await (const part of result.stream) {
            switch (part.type) {
                case "text-delta":
                    yield { type: "text", text: part.text };
                    break;
                case "error":
                    yield { type: "failed", error: part.error };
                    return;
                case "abort":
                    yield { type: "aborted" };
                    return;
                case "finish":
                    finishReason = part.finishReason;
                    break;
            }
        }

        if (finishReason === undefined)
            return;

        const finalStep = await result.finalStep;
        const usage = await result.totalUsage;
        yield { type: "finished", finishReason, continuation: this.continuation(finalStep.providerMetadata), usage: {
            inputTokens: usage.inputTokens, outputTokens: usage.outputTokens, totalTokens: usage.totalTokens,
        } };
    }
}
