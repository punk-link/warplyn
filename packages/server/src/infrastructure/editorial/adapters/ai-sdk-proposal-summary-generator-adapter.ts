import type { LanguageModel } from "ai";
import { z } from "zod";
import type { ProposalChange, ProposalChangeSummary } from "@skladno/shared";

import type { ProposalSummaryGenerator } from "../../../application/editorial/proposals/proposal-summary-generator.js";
import { EDITORIAL_ENGINE_ERROR } from "../../../application/editorial/engine/editorial-engine-errors.js";
import { EditorialEngineError } from "../../../application/editorial/engine/editorial-engine-error.js";
import { isAcceptedFinish, type SupportingTextProviderOptions } from "./ai-sdk-provider.js";
import type { StructuredModelExecutor } from "../../../application/model-execution/structured-model-executor.js";
import { AiSdkStructuredModelExecutor } from "./model-execution/ai-sdk-structured-model-executor.js";
import { AssistantInstructionSource } from "../../instructions/assistant-instruction-source.js";


const summariesSchema = z.object({
    summaries: z.array(z.object({
        changeId: z.string().min(1),
        summary: z.string().min(1).max(240),
    })),
});


export class AiSdkProposalSummaryGeneratorAdapter implements ProposalSummaryGenerator {
    private readonly executor: StructuredModelExecutor;


    constructor(
        model: LanguageModel,
        providerOptions: SupportingTextProviderOptions = undefined,
        executor?: StructuredModelExecutor,
        private readonly instructionSource = new AssistantInstructionSource(),
    ) {
        this.executor = executor ?? new AiSdkStructuredModelExecutor(model, providerOptions);
    }


    async summarize(changes: ProposalChange[], interfaceLocale: string, signal: AbortSignal): Promise<ProposalChangeSummary[]> {
        if (changes.length === 0)
            return [];

        const result = await this.executor.generate({
            signal,
            prompt: this.instructionSource.render("supporting.proposal-summary", {
                interfaceLocale,
                changes: JSON.stringify(changes.map((change) => ({
                    changeId: change.id,
                    original: change.baseLines.join("\n").slice(0, 6000),
                    proposed: change.proposalLines.join("\n").slice(0, 6000),
                }))),
            }).text,
            schema: summariesSchema,
        });

        if (!isAcceptedFinish(result.finishReason))
            throw new EditorialEngineError(EDITORIAL_ENGINE_ERROR.INVALID_OUTPUT, EDITORIAL_ENGINE_ERROR.INVALID_OUTPUT);

        const requestedIds = new Set(changes.map((change) => change.id));

        return (result.output?.summaries ?? []).filter((summary) => requestedIds.has(summary.changeId));
    }
}
