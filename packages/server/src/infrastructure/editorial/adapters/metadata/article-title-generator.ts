import { z } from "zod";

import type { ArticleTitleGenerator as ArticleTitleGeneratorPort } from "../../../../application/editorial/metadata/ports/article-title-generator.js";
import { MODEL_EXECUTION_ERROR } from "../../../../application/model-execution/errors/model-execution-errors.js";
import { ModelExecutionError } from "../../../../application/model-execution/errors/model-execution-error.js";
import { acceptsModelCompletion } from "../../../../application/model-execution/policies/model-execution-policy.js";
import type { StructuredModelExecutor } from "../../../../application/model-execution/ports/structured-model-executor.js";
import { AssistantInstructionSource } from "../../../instructions/assistant-instruction-source.js";


export class ArticleTitleGenerator implements ArticleTitleGeneratorPort {
    constructor(
        private readonly executor: StructuredModelExecutor,
        private readonly instructionSource = new AssistantInstructionSource(),
    ) { }


    async alternatives(input: Parameters<NonNullable<ArticleTitleGeneratorPort["alternatives"]>>[0], signal: AbortSignal): Promise<string[]> {
        const compositionName = {
            title: "alternativeTitle",
            opening: "alternativeOpening",
            discussion: "alternativeDiscussion",
        } as const;
        const result = await this.executor.generate(
            {
                signal,
                system: this.instructionSource.renderComposition({ name: compositionName[input.kind] }).text,
                prompt: JSON.stringify(
                    {
                        title: input.title,
                        language: input.language,
                        writing: input.content,
                        style: input.style,
                        authorInstructions: input.authorInstructions
                    }
                ),
                schema: z.object({ suggestions: z.array(z.string().trim().min(1).max(input.kind === "title" ? 120 : 2000)).length(3) }),
            }
        );
        signal.throwIfAborted();
        if (!acceptsModelCompletion(result.finishReason) || !result.output)
            throw new ModelExecutionError(MODEL_EXECUTION_ERROR.INVALID_OUTPUT, MODEL_EXECUTION_ERROR.INVALID_OUTPUT);

        return result.output.suggestions;
    }


    async generate(content: string, signal: AbortSignal, language?: string): Promise<string> {
        const result = await this.executor.generate(
            {
                signal,
                system: this.instructionSource.render("supporting.generated-title", {}).text,
                prompt: JSON.stringify({ language, writing: Array.from(content).slice(0, 12000).join("") }),
                schema: z.object({ title: z.string().max(120), confident: z.boolean() }),
            }
        );

        signal.throwIfAborted();
        if (!acceptsModelCompletion(result.finishReason) || !result.output?.confident || !result.output.title.trim())
            throw new ModelExecutionError(MODEL_EXECUTION_ERROR.INVALID_OUTPUT, MODEL_EXECUTION_ERROR.INVALID_OUTPUT);

        return result.output.title.trim();
    }
}
