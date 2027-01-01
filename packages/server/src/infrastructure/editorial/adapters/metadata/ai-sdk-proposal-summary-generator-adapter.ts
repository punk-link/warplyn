import type { LanguageModel } from "ai";
import { defaultModelExecutionPolicy, type ModelExecutionPolicy } from "@skladno/shared";
import { z } from "zod";
import type { ProposalChange, ProposalChangeSummary } from "@skladno/shared";

import type { ProposalSummaryGenerator } from "../../../../application/editorial/proposals/ports/proposal-summary-generator.js";
import { MODEL_EXECUTION_ERROR } from "../../../../application/model-execution/errors/model-execution-errors.js";
import { ModelExecutionError } from "../../../../application/model-execution/errors/model-execution-error.js";
import { isAcceptedFinish, type SupportingTextProviderOptions } from "../../../model-execution/providers/ai-sdk-provider.js";
import type { StructuredModelExecutor } from "../../../../application/model-execution/ports/structured-model-executor.js";
import { AiSdkStructuredModelExecutor } from "../../../model-execution/invocation/ai-sdk-structured-model-executor.js";
import { AssistantInstructionSource } from "../../../instructions/assistant-instruction-source.js";
import { proposalSummaryLimits } from "../../../../application/editorial/proposals/proposal-summary-limits.js";


const summariesSchema = z.object(
    {
        summaries: z.array(
            z.object(
                {
                    changeId: z.string().min(1),
                    summary: z.string().min(1).max(proposalSummaryLimits.maxSummaryLength),
                }
            )
        ),
    }
);


export class AiSdkProposalSummaryGeneratorAdapter implements ProposalSummaryGenerator {
    private readonly executor: StructuredModelExecutor;


    constructor(
        model: LanguageModel,
        providerOptions: SupportingTextProviderOptions = undefined,
        executor?: StructuredModelExecutor,
        private readonly instructionSource = new AssistantInstructionSource(),
        executionPolicy: ModelExecutionPolicy = defaultModelExecutionPolicy,
    ) {
        this.executor = executor ?? new AiSdkStructuredModelExecutor(model, providerOptions, undefined, executionPolicy);
    }


    async summarize(changes: ProposalChange[], interfaceLocale: string, signal: AbortSignal): Promise<ProposalChangeSummary[]> {
        if (changes.length === 0)
            return [];

        const result = await this.executor.generate(
            {
                signal,
                system: this.instructionSource.render("supporting.proposal-summary", { interfaceLocale }).text,
                prompt: JSON.stringify(
                    changes.map(
                        (change) => ({
                            changeId: change.id,
                            original: change.baseLines.join("\n").slice(0, proposalSummaryLimits.maxExcerptLength),
                            proposed: change.proposalLines.join("\n").slice(0, proposalSummaryLimits.maxExcerptLength),
                        })
                    )
                ),
                schema: summariesSchema,
            }
        );

        if (!isAcceptedFinish(result.finishReason))
            throw new ModelExecutionError(MODEL_EXECUTION_ERROR.INVALID_OUTPUT, MODEL_EXECUTION_ERROR.INVALID_OUTPUT);

        const requestedIds = new Set(changes.map((change) => change.id));

        return (result.output?.summaries ?? []).filter((summary) => requestedIds.has(summary.changeId));
    }
}
