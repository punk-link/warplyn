import type { ModelMessage } from "../../model-execution/contracts/model-message.js";
import {
    EDITORIAL_OPERATION,
    type EditorialOperation,
    type StyleProfile,
} from "@skladno/shared";

import { success, type ApplicationResult } from "../../errors/application-result.js";
import { unwrapApplicationResult } from "../../errors/unwrap-application-result.js";
import type { EditorialInstructionRenderer } from "../ports/editorial-instruction-renderer.js";
import type { EditorialSkillGuidance } from "../contracts/editorial-skill-guidance.js";
import { EditorialStylePrompts } from "./editorial-style-prompts.js";
import { formatSelectionContext, type SelectionContext } from "../../capabilities/contracts/selection-context.js";


interface EditorialPromptBaseInput {
    operation: EditorialOperation;
    article: string;
    articleTitle?: string;
    selectionContext?: SelectionContext;
    authorContext: string;
    skillId?: string;
    skill?: EditorialSkillGuidance;
    surroundingArticleCharacterCount?: number;
    styleProfile?: StyleProfile;
    articleStyleRules?: string;
    targetArticleCharacterLimit?: number;
    targetLanguage?: string;
}


type EditorialPromptInput = EditorialPromptBaseInput & (
    | { articleSelection: true; selectionContextPolicy: string }
    | { articleSelection?: false; selectionContextPolicy?: never }
);


function assertValidSelectionContextPolicy(input: EditorialPromptInput): void {
    if (input.articleSelection && (typeof input.selectionContextPolicy !== "string" || !input.selectionContextPolicy.trim()))
        throw new Error("Selection-scoped editorial prompts require a nonblank selection context policy.");
}


function getSkillInstructions(input: EditorialPromptInput): string {
    return input.skill?.instructions ?? "";
}


function createAuthorGuidance(authorContext: string): string {
    return authorContext.trim() || "No additional author guidance was provided.";
}


export function isEditorialOperation(value: string): value is EditorialOperation {
    return Object.values(EDITORIAL_OPERATION).includes(value as EditorialOperation);
}


function createTalkingPointsPrompt(input: EditorialPromptInput, instructions: EditorialInstructionRenderer): ModelMessage[] {
    const authorMessage = input.authorContext.trim();
    const source = input.articleSelection ? input.article.trim() : authorMessage || input.article.trim();
    let sourceLabel = "Article content";
    if (authorMessage)
        sourceLabel = "Author's message";

    if (input.articleSelection)
        sourceLabel = "Article selection";

    const authorGuidance = input.articleSelection && authorMessage
        ? `\n\n${instructions.render("editorial.talking-points-author-guidance", { authorMessage }).text}`
        : "";

    return [
        {
            role: "system",
            content: getSkillInstructions(input)
        },
        {
            role: "user",
            content: instructions.render(
                "editorial.talking-points-user",
                {
                    sourceLabel,
                    source: source || "No source content was provided.",
                    authorGuidance,
                }
            ).text,
        },
    ];
}


function createArticleTitleContext(input: EditorialPromptInput, instructions: EditorialInstructionRenderer): string {
    if (input.articleSelection)
        return "";

    return `${instructions.render("editorial.article-title-context", { articleTitle: input.articleTitle ?? "" }).text}\n\n`;
}


function createNarrativeDraftPrompt(input: EditorialPromptInput, instructions: EditorialInstructionRenderer): ModelMessage[] {
    const authorMessage = input.authorContext.trim();
    const sourceLabel = input.articleSelection ? "Article selection" : "Article content";
    const authorDirection = authorMessage
        ? `\n\n${instructions.render("editorial.narrative-author-direction", { authorMessage }).text}`
        : "";
    const lengthHint = createNarrativeLengthHint(input, instructions);
    const outputFormat = input.articleSelection
        ? instructions.render("editorial.output-selected-passage", {}).text
        : instructions.render("editorial.narrative-output-article", {}).text;
    const titleContext = createArticleTitleContext(input, instructions);

    return [
        {
            role: "system",
            content: getSkillInstructions(input)
        },
        {
            role: "user",
            content: instructions.render(
                "editorial.narrative-draft-user",
                {
                    outputFormat,
                    titleContext,
                    sourceLabel,
                    article: input.article.trim() || "No Article content was provided.",
                    authorDirection,
                    lengthHint,
                }
            ).text,
        },
    ];
}


function createNarrativeLengthHint(input: EditorialPromptInput, instructions: EditorialInstructionRenderer): string {
    const selectionHint = input.articleSelection
        ? instructions.render(
            "editorial.narrative-selection-size-guidance",
            {
                surroundingCharacterCount: String(input.surroundingArticleCharacterCount ?? 0),
            }
        ).text
        : "";
    return input.targetArticleCharacterLimit
        ? `\n\n${instructions.render(
            "editorial.narrative-size-guidance",
            {
                targetCharacterLimit: String(input.targetArticleCharacterLimit),
                selectionHint,
            }
        ).text}`
        : "";
}


function createFlowRevisionPrompt(input: EditorialPromptInput, instructions: EditorialInstructionRenderer): ModelMessage[] {
    const sourceLabel = input.articleSelection ? "Article selection" : "Current article";
    return [
        {
            role: "system",
            content: instructions.render(
                "editorial.flow-revision-system",
                {
                    skillInstructions: getSkillInstructions(input),
                }
            ).text,
        },
        {
            role: "user",
            content: instructions.render(
                "editorial.flow-revision-user",
                {
                    articleTitleContext: createArticleTitleContext(input, instructions),
                    sourceLabel,
                    article: input.article,
                    authorGuidance: createAuthorGuidance(input.authorContext),
                }
            ).text,
        },
    ];
}


function createReplacementPrompt(input: EditorialPromptInput, instructions: EditorialInstructionRenderer): ModelMessage[] {
    const sourceLabel = input.articleSelection ? "Article selection" : "Current article";
    const outputFormat = input.articleSelection
        ? instructions.render("editorial.output-selected-passage", {}).text
        : instructions.render("editorial.replacement-output-article", {}).text;
    return [
        { role: "system", content: getSkillInstructions(input) },
        {
            role: "user",
            content: instructions.render(
                "editorial.replacement-user",
                {
                    outputFormat,
                    articleTitleContext: createArticleTitleContext(input, instructions),
                    sourceLabel,
                    article: input.article,
                    authorGuidance: createAuthorGuidance(input.authorContext),
                }
            ).text,
        },
    ];
}


function createStylePrompts(input: EditorialPromptInput, instructions: EditorialInstructionRenderer): EditorialStylePrompts {
    return new EditorialStylePrompts(
        input,
        instructions,
        createArticleTitleContext(input, instructions),
        createAuthorGuidance(input.authorContext),
    );
}


export function createEditorialMessages(input: EditorialPromptInput, instructions: EditorialInstructionRenderer): ModelMessage[] {
    assertValidSelectionContextPolicy(input);

    const messages = unwrapApplicationResult(createSourceMessages(input, instructions));
    if (input.operation !== EDITORIAL_OPERATION.TRANSLATION && input.operation !== EDITORIAL_OPERATION.FACT_CHECK)
        messages.push(
            {
                role: "system",
                content: instructions.render("editorial.output-contract", {}).text,
            }
        );

    if (input.articleSelection && input.selectionContext)
        messages.push({ role: "user", content: formatSelectionContext(input.selectionContext) });

    if (input.articleSelection)
        return messages.map(
            (message) => message.role === "system"
                ? { ...message, content: `${message.content}\n\n${input.selectionContextPolicy}` }
                : message
        );

    return messages;
}


function createSourceMessages(input: EditorialPromptInput, instructions: EditorialInstructionRenderer): ApplicationResult<ModelMessage[]> {
    const skillMessages = createSkillSourceMessages(input, instructions);
    if (skillMessages)
        return skillMessages;

    if (input.operation === EDITORIAL_OPERATION.THESIS_TO_NARRATIVE)
        return success(createNarrativeDraftPrompt(input, instructions));

    if (input.operation === EDITORIAL_OPERATION.STYLE_REVIEW)
        return createStylePrompts(input, instructions).createStyleReviewPrompt();

    if (input.operation === EDITORIAL_OPERATION.TRANSLATION)
        return createStylePrompts(input, instructions).createTranslationPrompt();

    return success(createFlowRevisionPrompt(input, instructions));
}


function createSkillSourceMessages(
    input: EditorialPromptInput,
    instructions: EditorialInstructionRenderer,
): ApplicationResult<ModelMessage[]> | undefined {
    const skill = input.skill;
    if (skill?.execution.capability !== "generate_proposal")
        return undefined;

    if (skill.execution.source === "author_or_article")
        return success(createTalkingPointsPrompt(input, instructions));

    if (skill.execution.operation === "thesis_to_narrative")
        return success(createNarrativeDraftPrompt(input, instructions));

    const prompt = skill.execution.resultPolicy === "verified_edit"
        ? createFlowRevisionPrompt(input, instructions)
        : createReplacementPrompt(input, instructions);

    return success(prompt);
}
