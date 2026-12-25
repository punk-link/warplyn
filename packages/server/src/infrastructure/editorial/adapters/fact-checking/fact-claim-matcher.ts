import type { LanguageModel } from "ai";
import { defaultModelExecutionPolicy, type ModelExecutionPolicy } from "@skladno/shared";
import { z } from "zod";

import { MODEL_EXECUTION_ERROR } from "../../../../application/model-execution/errors/model-execution-errors.js";
import { ModelExecutionError } from "../../../../application/model-execution/errors/model-execution-error.js";
import { isAcceptedFinish } from "../../../model-execution/providers/ai-sdk-provider.js";
import { AiSdkStructuredModelExecutor } from "../../../model-execution/invocation/ai-sdk-structured-model-executor.js";
import type { FactCheckProvider } from "./fact-check-provider.js";
import { AssistantInstructionSource } from "../../../instructions/assistant-instruction-source.js";


/** A match is reused only when the model confirms every material qualifier remains unchanged. */
export function createFactClaimMatcher(
    model: LanguageModel,
    executionPolicy: ModelExecutionPolicy = defaultModelExecutionPolicy,
    instructionSource = new AssistantInstructionSource(),
): NonNullable<FactCheckProvider["matchClaims"]> {
    const executor = new AiSdkStructuredModelExecutor(model, undefined, undefined, executionPolicy);
    return async (claims, candidates, signal) => {
        const result = await executor.generate(
            {
                signal,
                system: instructionSource.render("fact-check.claim-matching-system", {}).text,
                prompt: JSON.stringify({ claims: claims.map((claim, claimIndex) => ({ claimIndex, claim })), candidates }),
                schema: z.object({ matches: z.array(z.object({ claimIndex: z.number().int().nonnegative(), factId: z.string() })) }),
            }
        );
        if (!result.output || !isAcceptedFinish(result.finishReason))
            throw new ModelExecutionError(MODEL_EXECUTION_ERROR.INVALID_OUTPUT, MODEL_EXECUTION_ERROR.INVALID_OUTPUT);

        const ids = new Set(candidates.map(({ factId }) => factId));

        return result.output.matches.filter(({ claimIndex, factId }) => claimIndex < claims.length && ids.has(factId));
    };
}
