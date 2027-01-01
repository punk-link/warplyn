import type { LanguageModel } from "ai";
import { defaultModelExecutionPolicy, type ModelExecutionPolicy } from "@skladno/shared";

import type { RevisionDescriptionGenerator } from "../../../../application/editorial/metadata/ports/revision-description-generator.js";
import { MODEL_EXECUTION_ERROR } from "../../../../application/model-execution/errors/model-execution-errors.js";
import { ModelExecutionError } from "../../../../application/model-execution/errors/model-execution-error.js";
import { isAcceptedFinish, type SupportingTextProviderOptions } from "../../../model-execution/providers/ai-sdk-provider.js";
import type { TextModelExecutor } from "../../../../application/model-execution/ports/text-model-executor.js";
import { AiSdkTextModelExecutor } from "../../../model-execution/invocation/ai-sdk-text-model-executor.js";
import { AssistantInstructionSource } from "../../../instructions/assistant-instruction-source.js";
import { revisionDescriptionLimits } from "../../../../application/editorial/metadata/revision-description-limits.js";


export class AiSdkRevisionDescriptionGeneratorAdapter implements RevisionDescriptionGenerator {
    private readonly executor: TextModelExecutor;


    constructor(
        model: LanguageModel,
        providerOptions: SupportingTextProviderOptions = undefined,
        executor?: TextModelExecutor,
        private readonly instructionSource = new AssistantInstructionSource(),
        executionPolicy: ModelExecutionPolicy = defaultModelExecutionPolicy,
    ) {
        this.executor = executor ?? new AiSdkTextModelExecutor(model, providerOptions, undefined, executionPolicy);
    }


    async generate(previousContent: string, content: string, interfaceLocale: string, signal: AbortSignal): Promise<string> {
        const changedContext = getChangedContext(previousContent, content);
        if (!changedContext.removed && !changedContext.added)
            throw new ModelExecutionError(MODEL_EXECUTION_ERROR.INVALID_OUTPUT, MODEL_EXECUTION_ERROR.INVALID_OUTPUT);

        const result = await this.executor.generate(
            {
                signal,
                system: this.instructionSource.render(
                    "supporting.revision-description",
                    {
                        interfaceLocale,
                    }
                ).text,
                prompt: JSON.stringify({ removed: changedContext.removed, added: changedContext.added }),
            }
        );
        const punctuationPattern = /^['"“”]+|['"“”]+$/g;
        const whitespacePattern = /\s+/g;
        const description = result.text.trim().replace(punctuationPattern, "").replace(whitespacePattern, " ")
            .slice(0, revisionDescriptionLimits.maxDescriptionLength);
        if (!isAcceptedFinish(result.finishReason) || !description)
            throw new ModelExecutionError(MODEL_EXECUTION_ERROR.INVALID_OUTPUT, MODEL_EXECUTION_ERROR.INVALID_OUTPUT);

        return description;
    }
}


function getChangedContext(previousContent: string, content: string): { removed: string; added: string } {
    let start = 0;
    while (start < previousContent.length && start < content.length && previousContent[start] === content[start])
        start += 1;

    let previousEnd = previousContent.length;
    let contentEnd = content.length;
    while (previousEnd > start && contentEnd > start && previousContent[previousEnd - 1] === content[contentEnd - 1]) {
        previousEnd -= 1;
        contentEnd -= 1;
    }

    return { removed: changeExcerpt(previousContent, start, previousEnd), added: changeExcerpt(content, start, contentEnd) };
}


function changeExcerpt(text: string, start: number, end: number): string {
    const sentences = new Intl.Segmenter(undefined, { granularity: "sentence" }).segment(text);
    const excerpt: string[] = [];
    let length = 0;
    for (const sentence of sentences) {
        if (sentence.index + sentence.segment.length <= start)
            continue;

        if (length + sentence.segment.length > revisionDescriptionLimits.maxExcerptCodeUnits)
            break;

        excerpt.push(sentence.segment);
        length += sentence.segment.length;
        if (sentence.index + sentence.segment.length >= end)
            break;
    }

    return excerpt.join("");
}
