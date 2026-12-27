import type { ModelMessage } from "../../../application/model-execution/contracts/model-message.js";
import type { EditorialEngineRequest } from "../../../application/editorial/engine/requests/editorial-engine-request.js";
import type { AssistantInstructionSource } from "../../instructions/assistant-instruction-source.js";
import { createEditorialMessages } from "../../instructions/create-editorial-messages.js";
import { getBoundedArticleContext } from "../../model-execution/budgets/bounded-model-context.js";


export function createStyleReviewRequestMessages(
    request: EditorialEngineRequest,
    instructions: AssistantInstructionSource,
    selectionContextPolicy: string,
): ModelMessage[] {
    return createEditorialMessages(
        {
            operation: request.operation,
            article: getBoundedArticleContext(request.article),
            articleTitle: request.articleTitle,
            selectionContext: request.selectionContext,
            authorContext: request.authorContext,
            skill: request.skill,
            styleProfile: request.styleProfile,
            articleStyleRules: request.articleStyleRules,
            ...(request.articleSelection
                ? { articleSelection: true, selectionContextPolicy }
                : { articleSelection: false }),
        },
        undefined,
        instructions
    );
}


export function createTranslationRequestMessages(
    request: EditorialEngineRequest,
    article: string,
    title: string,
    targetLanguage: string,
    instructions: AssistantInstructionSource,
): ModelMessage[] {
    return createEditorialMessages(
        {
            operation: request.operation,
            article,
            articleTitle: title,
            authorContext: request.authorContext,
            styleProfile: request.styleProfile,
            skill: request.skill,
            targetLanguage
        },
        undefined,
        instructions
    );
}

