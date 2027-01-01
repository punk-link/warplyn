import { generateText, Output, type LanguageModel } from "ai";
import { defaultModelExecutionPolicy, type ModelExecutionPolicy } from "@skladno/shared";
import type { StructuredModelExecutor } from "../../../application/model-execution/ports/structured-model-executor.js";
import { createAiSdkGenerationOptions, type SupportingTextProviderOptions } from "../providers/ai-sdk-provider.js";
import type { z } from "zod";
import type { TelemetryAiStage, TelemetryCaptureSource } from "@skladno/shared";
import { runWithModelRecovery } from "../recovery/model-call-recovery.js";
import { composeModelSystemRules } from "../../instructions/compose-model-system-rules.js";


export class AiSdkStructuredModelExecutor implements StructuredModelExecutor {
    constructor(
        private readonly model: LanguageModel,
        private readonly providerOptions?: SupportingTextProviderOptions,
        private readonly diagnostics?: { stage: TelemetryAiStage; telemetry?: TelemetryCaptureSource },
        private readonly executionPolicy: ModelExecutionPolicy = defaultModelExecutionPolicy
    ) { }


    async generate<T>(request: { prompt: string; system?: string; schema: z.ZodType<T>; signal: AbortSignal }) {
        const result = await runWithModelRecovery(
            () => generateText(
                {
                    ...createAiSdkGenerationOptions(
                        {
                            model: this.model,
                            signal: request.signal,
                            providerOptions: this.providerOptions,
                            executionPolicy: this.executionPolicy,
                            streaming: false,
                            ...this.diagnostics
                        }
                    ),
                    prompt: request.prompt,
                    instructions: composeModelSystemRules(request.system),
                    output: Output.object({ schema: request.schema }),
                }
            ),
            {
                signal: request.signal,
                replaySafe: true,
                policy: this.executionPolicy,
            }
        );

        return {
            get output() {
                return result.output;
            },
            finishReason: result.finishReason,
            usage: {
                inputTokens: result.totalUsage.inputTokens,
                outputTokens: result.totalUsage.outputTokens,
                totalTokens: result.totalUsage.totalTokens,
            }
        };
    }
}
