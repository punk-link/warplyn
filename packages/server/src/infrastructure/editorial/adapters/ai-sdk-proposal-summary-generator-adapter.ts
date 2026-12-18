import type { LanguageModel } from "ai";
import { z } from "zod";
import type { ProposalChange, ProposalChangeSummary } from "@skladno/shared";

import type { ProposalSummaryGenerator } from "../../../application/editorial/proposals/proposal-summary-generator.js";
import { EDITORIAL_ENGINE_ERROR } from "../../../application/editorial/engine/editorial-engine-errors.js";
import { EditorialEngineError } from "../../../application/editorial/engine/editorial-engine-error.js";
import { isAcceptedFinish, type SupportingTextProviderOptions } from "./ai-sdk-provider.js";
import type { StructuredModelExecutor } from "../../../application/model-execution/structured-model-executor.js";
import { AiSdkStructuredModelExecutor } from "./model-execution/ai-sdk-structured-model-executor.js";


const summariesSchema = z.object({
    summaries: z.array(z.object({
        changeId: z.string().min(1),
        summary: z.string().min(1).max(240),
    })),
});


export class AiSdkProposalSummaryGeneratorAdapter implements ProposalSummaryGenerator {
    private readonly executor: StructuredModelExecutor;


    constructor(model: LanguageModel, providerOptions: SupportingTextProviderOptions = undefined, executor?: StructuredModelExecutor) {
        this.executor = executor ?? new AiSdkStructuredModelExecutor(model, providerOptions);
    }


    async summarize(changes: ProposalChange[], interfaceLocale: string, signal: AbortSignal): Promise<ProposalChangeSummary[]> {
        if (changes.length === 0)
            return [];

        const instructions = "Summarize each proposed editorial change in one short, neutral sentence for the Author reviewing it. " +
            `Write every summary in the interface locale ${interfaceLocale}, regardless of the Article language. ` +
            "Describe only what changed and why it helps when that is evident. " +
            "Do not endorse the change, invent facts, or repeat the full text. Preserve each changeId exactly.";

        const result = await this.executor.generate({
            signal,
            prompt: `${instructions}\n\n${JSON.stringify(changes.map((change) => ({ changeId: change.id, original: change.baseLines.join("\n").slice(0, 6000), proposed: change.proposalLines.join("\n").slice(0, 6000) })))}`,
            schema: summariesSchema,
        });

        if (!isAcceptedFinish(result.finishReason))
            throw new EditorialEngineError(EDITORIAL_ENGINE_ERROR.INVALID_OUTPUT, EDITORIAL_ENGINE_ERROR.INVALID_OUTPUT);

        const requestedIds = new Set(changes.map((change) => change.id));

        return (result.output?.summaries ?? []).filter((summary) => requestedIds.has(summary.changeId));
    }
}
