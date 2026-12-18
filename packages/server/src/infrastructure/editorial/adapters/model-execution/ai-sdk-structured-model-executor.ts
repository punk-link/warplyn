import { generateText, Output, type LanguageModel } from "ai";
import type { StructuredModelExecutor } from "../../../../application/model-execution/structured-model-executor.js";
import { createAiSdkGenerationOptions, type SupportingTextProviderOptions } from "../ai-sdk-provider.js";
import type { z } from "zod";
import type { TelemetryAiStage, TelemetryCaptureSource } from "@skladno/shared";


export class AiSdkStructuredModelExecutor implements StructuredModelExecutor {
    constructor(private readonly model: LanguageModel, private readonly providerOptions?: SupportingTextProviderOptions,
        private readonly diagnostics?: { stage: TelemetryAiStage; telemetry?: TelemetryCaptureSource }) { }


    async generate<T>(request: { prompt: string; system?: string; schema: z.ZodType<T>; signal: AbortSignal }) {
        const result = await generateText({
            ...createAiSdkGenerationOptions({ model: this.model, signal: request.signal, providerOptions: this.providerOptions, ...this.diagnostics }),
            prompt: request.prompt,
            system: request.system,
            output: Output.object({ schema: request.schema }),
        });

        return {
            get output() {
                return result.output;
            }, finishReason: result.finishReason, usage: {
                inputTokens: result.totalUsage.inputTokens,
                outputTokens: result.totalUsage.outputTokens,
                totalTokens: result.totalUsage.totalTokens,
            }
        };
    }
}
