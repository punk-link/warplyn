import { generateText, type LanguageModel, type ToolSet, type ToolChoice } from "ai";
import { defaultModelExecutionPolicy, type ModelExecutionPolicy } from "@skladno/shared";
import type { TextModelExecutor } from "../../../application/model-execution/ports/text-model-executor.js";
import { createAiSdkGenerationOptions, type SupportingTextProviderOptions } from "../providers/ai-sdk-provider.js";
import { runWithModelRecovery } from "../recovery/model-call-recovery.js";
import { composeModelSystemRules } from "../../instructions/compose-model-system-rules.js";


export class AiSdkTextModelExecutor implements TextModelExecutor {
    constructor(
        private readonly model: LanguageModel,
        private readonly providerOptions?: SupportingTextProviderOptions,
        private readonly research?: { tools: ToolSet; toolChoice?: ToolChoice<ToolSet> },
        private readonly executionPolicy: ModelExecutionPolicy = defaultModelExecutionPolicy
    ) { }


    async generate(request: { prompt: string; system?: string; signal: AbortSignal }) {
        const result = await runWithModelRecovery(
            () => generateText(
                {
                    ...createAiSdkGenerationOptions(
                        {
                            model: this.model,
                            signal: request.signal,
                            providerOptions: this.providerOptions,
                            executionPolicy: this.executionPolicy,
                            streaming: false
                        }
                    ),
                    prompt: request.prompt,
                    instructions: composeModelSystemRules(request.system),
                    ...this.research,
                }
            ),
            {
                signal: request.signal,
                replaySafe: !this.research,
                policy: this.executionPolicy,
            }
        );

        return {
            text: result.text,
            sources: result.sources,
            finishReason: result.finishReason,
            usage: {
                inputTokens: result.totalUsage.inputTokens,
                outputTokens: result.totalUsage.outputTokens,
                totalTokens: result.totalUsage.totalTokens,
            }
        };
    }
}
