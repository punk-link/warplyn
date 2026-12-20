import { generateText, Output } from "ai";
import type { PreparedModelRequest } from "./prepared-model-request.js";
import type { z } from "zod";


/** Compatibility boundary for existing infrastructure-built message requests. */
export class AiSdkStructuredRequestExecutor {
    constructor(private readonly options: PreparedModelRequest,
        private readonly continuation: (metadata: unknown) => string | undefined) { }


    async generate<T>(schema: z.ZodType<T>) {
        const result = await generateText({ ...this.options, output: Output.object({ schema }) });
        return {
            get output() {
                return result.output;
            },
            finishReason: result.finishReason,
            continuation: this.continuation(result.providerMetadata),
            usage: { inputTokens: result.totalUsage.inputTokens, outputTokens: result.totalUsage.outputTokens,
                totalTokens: result.totalUsage.totalTokens },
        };
    }
}
