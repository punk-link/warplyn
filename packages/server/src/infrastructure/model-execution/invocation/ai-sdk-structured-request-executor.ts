import { generateText, Output } from "ai";
import { defaultModelExecutionPolicy, type ModelExecutionPolicy } from "@skladno/shared";
import type { PreparedModelRequest } from "./prepared-model-request.js";
import type { z } from "zod";
import { runWithModelRecovery } from "../recovery/model-call-recovery.js";
import { createAiSdkTotalTimeout } from "../providers/ai-sdk-provider.js";
import { composeModelSystemRules } from "../../instructions/compose-model-system-rules.js";


/** Compatibility boundary for existing infrastructure-built message requests. */
export class AiSdkStructuredRequestExecutor {
    constructor(
        private readonly options: PreparedModelRequest,
        private readonly continuation: (metadata: unknown) => string | undefined,
        private readonly replaySafe: boolean,
        private readonly executionPolicy: ModelExecutionPolicy = defaultModelExecutionPolicy
    ) { }


    async generate<T>(schema: z.ZodType<T>) {
        const result = await runWithModelRecovery(
            () => generateText(
                {
                    ...this.options,
                    instructions: composeModelSystemRules(this.options.instructions),
                    maxRetries: 0,
                    timeout: createAiSdkTotalTimeout(this.executionPolicy),
                    output: Output.object({ schema }),
                }
            ),
            {
                signal: this.options.abortSignal,
                replaySafe: this.replaySafe,
                policy: this.executionPolicy,
            }
        );
        return {
            get output() {
                return result.output;
            },
            finishReason: result.finishReason,
            continuation: this.continuation(result.providerMetadata),
            usage: {
                inputTokens: result.totalUsage.inputTokens,
                outputTokens: result.totalUsage.outputTokens,
                totalTokens: result.totalUsage.totalTokens
            },
        };
    }
}
