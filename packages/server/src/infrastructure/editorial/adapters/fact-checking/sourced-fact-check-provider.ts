import { randomUUID } from "node:crypto";
import type { LanguageModel } from "ai";
import { defaultModelExecutionPolicy, type ModelExecutionPolicy } from "@skladno/shared";
import { z } from "zod";

import { MODEL_EXECUTION_ERROR } from "../../../../application/model-execution/errors/model-execution-errors.js";
import { ModelExecutionError } from "../../../../application/model-execution/errors/model-execution-error.js";
import { isAcceptedFinish } from "../../../model-execution/providers/ai-sdk-provider.js";
import { AiSdkStructuredModelExecutor } from "../../../model-execution/invocation/ai-sdk-structured-model-executor.js";
import { createFactCheckClaimPrompt } from "./fact-check-claim-prompt.js";
import type { FactCheckProvider } from "./fact-check-provider.js";
import type { FactCheckResearch } from "./fact-check-research.js";
import { claimSchema, findingSchema } from "./fact-check-schemas.js";
import { AssistantInstructionSource } from "../../../instructions/assistant-instruction-source.js";
import { factCheckLimits } from "../../../../application/editorial/fact-checking/fact-check-limits.js";


export function createSourcedFactCheckProvider(
    model: LanguageModel,
    research: FactCheckProvider["researchClaims"],
    executionPolicy: ModelExecutionPolicy = defaultModelExecutionPolicy,
    instructionSource = new AssistantInstructionSource(),
): FactCheckProvider {
    const executor = new AiSdkStructuredModelExecutor(model, undefined, undefined, executionPolicy);
    return {
        researchStage: "web_research",
        async extractClaims(article, instructions, signal, previousFindings = []) {
            const result = await executor.generate(
                {
                    signal,
                    system: instructions,
                    prompt: createFactCheckClaimPrompt(article, previousFindings, instructionSource),
                    schema: z.object({ claims: z.array(claimSchema).max(factCheckLimits.maxNewClaims + previousFindings.length) }),
                }
            );
            if (!result.output || !isAcceptedFinish(result.finishReason))
                throw new ModelExecutionError(MODEL_EXECUTION_ERROR.INVALID_OUTPUT, MODEL_EXECUTION_ERROR.INVALID_OUTPUT);

            return { responseId: randomUUID(), claims: result.output.claims };
        },
        researchClaims: research,
        async evaluateClaims(findings: FactCheckResearch[], instructions, signal) {
            const result = await executor.generate(
                {
                    signal,
                    system: instructions,
                    prompt: instructionSource.render(
                        "fact-check.sourced-evidence-user",
                        {
                            researchEvidence: JSON.stringify(findings),
                        }
                    ).text,
                    schema: z.object({ findings: z.array(findingSchema) }),
                }
            );
            if (!result.output || !isAcceptedFinish(result.finishReason))
                throw new ModelExecutionError(MODEL_EXECUTION_ERROR.INVALID_OUTPUT, MODEL_EXECUTION_ERROR.INVALID_OUTPUT);

            return { responseId: randomUUID(), findings: result.output.findings };
        },
    };
}
