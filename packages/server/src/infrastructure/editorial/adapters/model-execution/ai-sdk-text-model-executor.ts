import { generateText, type LanguageModel, type ToolSet, type ToolChoice } from "ai";
import type { TextModelExecutor } from "../../../../application/model-execution/text-model-executor.js";
import { createAiSdkGenerationOptions, type SupportingTextProviderOptions } from "../ai-sdk-provider.js";


export class AiSdkTextModelExecutor implements TextModelExecutor {
    constructor(private readonly model: LanguageModel, private readonly providerOptions?: SupportingTextProviderOptions,
        private readonly research?: { tools: ToolSet; toolChoice?: ToolChoice<ToolSet> }) { }


    async generate(request: { prompt: string; system?: string; signal: AbortSignal }) {
        const result = await generateText({
            ...createAiSdkGenerationOptions({ model: this.model, signal: request.signal, providerOptions: this.providerOptions }),
            prompt: request.prompt,
            system: request.system,
            ...this.research,
        });

        return {
            text: result.text, sources: result.sources, finishReason: result.finishReason, usage: {
                inputTokens: result.totalUsage.inputTokens,
                outputTokens: result.totalUsage.outputTokens,
                totalTokens: result.totalUsage.totalTokens,
            }
        };
    }
}
