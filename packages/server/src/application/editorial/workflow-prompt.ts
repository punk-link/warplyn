import type { ModelMessage } from "ai";
import {
    APPLICATION_ERROR,
    EDITORIAL_OPERATION,
    editorialOperationSkillMap,
    typographyRuleId,
    typographyRuleLabel,
    type EditorialOperation,
    type StyleProfile,
} from "@skladno/shared";

import { failure, success, type ApplicationResult } from "../errors/application-result.js";
import { unwrapApplicationResult } from "../errors/unwrap-application-result.js";
import type { AssistantSkillSource } from "../assistant/skills/assistant-skill-source.js";
import { createSkillGuidance } from "../assistant/skills/create-skill-guidance.js";
import type { SkillGuidance } from "../assistant/skills/skill-guidance.js";
import { formatSelectionContext, type SelectionContext } from "./selection-context.js";


interface EditorialPromptBaseInput {
    operation: EditorialOperation;
    article: string;
    articleTitle?: string;
    selectionContext?: SelectionContext;
    authorContext: string;
    skillId?: string;
    skill?: SkillGuidance;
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


function formatStyleTraits(profile: StyleProfile): string {
    return profile.traits
        .map((trait) => `- ${trait.id}: ${trait.label} (${trait.evidence})`)
        .join("\n");
}


function formatNumberedRules(rules: string, prefix: string): string {
    return rules.split("\n").map((rule) => rule.trim()).filter(Boolean).map((rule, index) => `- ${prefix}-${index + 1}: ${rule}`).join("\n") || "None.";
}


export function isEditorialOperation(value: string): value is EditorialOperation {
    return Object.values(EDITORIAL_OPERATION).includes(value as EditorialOperation);
}


function createTalkingPointsPrompt(input: EditorialPromptInput): ModelMessage[] {
    const authorMessage = input.authorContext.trim();
    const source = input.articleSelection ? input.article.trim() : authorMessage || input.article.trim();
    let sourceLabel = "Article content";
    if (authorMessage)
        sourceLabel = "Author's message";

    if (input.articleSelection)
        sourceLabel = "Article selection";

    const guidance = input.articleSelection && authorMessage
        ? `\n\nAuthor message (supplementary direction or material that may extend the selection):\n${authorMessage}`
        : "";

    return [
        {
            role: "system",
            content: getSkillInstructions(input)
        },
        {
            role: "user",
            content: `${sourceLabel}:\n${source || "No source content was provided."}${guidance}`
        },
    ];
}


function createArticleTitleContext(input: EditorialPromptInput): string {
    if (input.articleSelection)
        return "";

    return `Current Article title:\n${input.articleTitle ?? ""}\n\n`;
}


function createNarrativeDraftPrompt(input: EditorialPromptInput): ModelMessage[] {
    const authorMessage = input.authorContext.trim();
    const sourceLabel = input.articleSelection ? "Article selection" : "Article content";
    const authorDirection = authorMessage ? `\n\nAuthor message (highest-priority direction and supplementary material):\n${authorMessage}` : "";
    const lengthHint = input.targetArticleCharacterLimit
        ? `\n\nAdvisory target for the resulting complete Article: about ${input.targetArticleCharacterLimit} characters. This is a composition hint, not a hard limit on your response.${input.articleSelection ? ` The unchanged surrounding Article currently contains ${input.surroundingArticleCharacterCount ?? 0} characters; size this replacement with the complete Article in mind.` : ""}`
        : "";
    const outputFormat = input.articleSelection
        ? "Selected-passage Markdown replacement."
        : "Full Article Markdown proposal.";
    const titleContext = createArticleTitleContext(input);

    return [
        {
            role: "system",
            content: getSkillInstructions(input)
        },
        {
            role: "user",
            content: `Output format:\n${outputFormat}\n\n${titleContext}${sourceLabel}:\n${input.article.trim() || "No Article content was provided."}${authorDirection}${lengthHint}`
        },
    ];
}


function createStyleReviewPrompt(input: EditorialPromptInput): ApplicationResult<ModelMessage[]> {
    if (!input.styleProfile)
        return failure(APPLICATION_ERROR.STYLE_CORPUS_REQUIRED);

    return success([
        {
            role: "system",
            content: getSkillInstructions(input),
        },
        {
            role: "user",
            content:
                `${createArticleTitleContext(input)}Current article:\n${input.article}\n\n` +
                `Corpus confidence: ${input.styleProfile.confidence} (${input.styleProfile.corpusItemCount} item(s), ` +
                `${input.styleProfile.characterCount} characters).\n\n` +
                `Typography language: ${input.styleProfile.rules.typographyCapture?.language ?? "Unspecified"}.\n` +
                "Use only supplied typography conventions; do not default to English for an unspecified language.\n\n" +
                `Supplied corpus traits:\n${formatStyleTraits(input.styleProfile)}\n\nGlobal rules:\n` +
                `${formatNumberedRules(input.styleProfile.rules.manual, "global-rule")}\n\n` +
                `Contextual typography rules:\n${input.styleProfile.rules.typography
                    .filter((rule) => rule.definition.kind === "contextual")
                    .map((rule) => `${typographyRuleId(rule)}: ${typographyRuleLabel(rule)}`)
                    .join("\n") || "None"
                }\n` +
                "Mechanical typography is checked locally after your Proposal. Preserve numbers, code, URLs, and quoted words. " +
                "If guidance conflicts, leave disputed text unchanged and explain which supplied rules need clarification in a Finding.\n\n" +
                `This Article rules:\n${formatNumberedRules(input.articleStyleRules ?? "", "article-rule")}\n\n` +
                `Author guidance:\n${createAuthorGuidance(input.authorContext)}`,
        },
    ]);
}


function createTranslationStyleSections(input: EditorialPromptInput): string[] {
    const typography = input.styleProfile?.rules.typography
        .filter((rule) => rule.definition.kind === "contextual")
        .map((rule) => `${typographyRuleId(rule)}: ${typographyRuleLabel(rule)}`).join("\n");
    const sections: string[] = [];
    if (typography)
        sections.push(`Supplied typography rules (use only if applicable to target language):\n${typography}`);

    if (input.styleProfile)
        sections.push(
            `Global rules:\n${formatNumberedRules(input.styleProfile.rules.manual, "global-rule")}`,
            `Learned traits (confidence: ${input.styleProfile.confidence}):\n${formatStyleTraits(input.styleProfile)}`,
            `Phrases to avoid when applicable to target language:\n${input.styleProfile.phrasesToAvoid.join("\n")}`,
        );

    sections.push(`Article rules:\n${formatNumberedRules(input.articleStyleRules ?? "", "article-rule")}`);
    return sections;
}


function createTranslationInstructions(input: EditorialPromptInput): string {
    const preservation = "Preserve meaning, claims, numbers, URLs, code, technical terms, and Author voice.";
    const precedence = "For conflicting style guidance, current translation instructions take precedence over Article rules, " +
        "then global rules, then learned traits.";
    const languageApplicability = "Apply language-specific rules only when applicable to the target language. " +
        "Do not impose source-language typography on the translation. Respect target-language vocabulary, " +
        "sentence complexity, tone, and proficiency preferences.";
    const traitConfidence = "Low-confidence learned traits are tentative. ";
    const policy = [preservation, precedence, languageApplicability, traitConfidence].join(" ");
    return [getSkillInstructions(input), policy, ...createTranslationStyleSections(input)].join("\n\n");
}


function createTranslationPrompt(input: EditorialPromptInput): ApplicationResult<ModelMessage[]> {
    if (!input.targetLanguage?.trim())
        return failure(APPLICATION_ERROR.TARGET_LANGUAGE_REQUIRED);

    return success([
        {
            role: "system",
            content: createTranslationInstructions(input)
        },
        {
            role: "user",
            content: `Target language:\n${input.targetLanguage.trim()}\n\nCurrent Article title:\n${input.articleTitle ?? ""}\n\nCurrent article:\n${input.article}\n\nAuthor guidance:\n${createAuthorGuidance(input.authorContext)}`
        },
    ]);
}


function createFlowRevisionPrompt(input: EditorialPromptInput): ModelMessage[] {
    const sourceLabel = input.articleSelection ? "Article selection" : "Current article";
    return [
        {
            role: "system",
            content: `${getSkillInstructions(input)}\n\nWhen Author guidance requests a specific textual change, make only that change. Preserve all other wording, punctuation, and formatting exactly.`
        },
        {
            role: "user",
            content: `${createArticleTitleContext(input)}${sourceLabel}:\n${input.article}\n\nAuthor guidance:\n${createAuthorGuidance(input.authorContext)}`
        },
    ];
}


function createReplacementPrompt(input: EditorialPromptInput): ModelMessage[] {
    const sourceLabel = input.articleSelection ? "Article selection" : "Current article";
    const outputFormat = input.articleSelection ? "Selected-passage Markdown replacement." : "Full Article body Markdown proposal.";
    return [
        { role: "system", content: getSkillInstructions(input) },
        { role: "user", content: `Output format:\n${outputFormat}\n\n${createArticleTitleContext(input)}${sourceLabel}:\n${input.article}\n\nAuthor guidance:\n${createAuthorGuidance(input.authorContext)}` },
    ];
}


export function createEditorialMessages(input: EditorialPromptInput, builtIns: AssistantSkillSource): ModelMessage[] {
    assertValidSelectionContextPolicy(input);

    if (!input.skill) {
        const skillId = input.skillId ?? editorialOperationSkillMap[input.operation];
        const summary = builtIns.summaries().find((skill) => skill.reference.id === skillId);
        input = { ...input, skill: createSkillGuidance(summary ? builtIns.load(summary.reference) : undefined) };
    }

    const messages = unwrapApplicationResult(createSourceMessages(input));
    if (input.operation !== EDITORIAL_OPERATION.TRANSLATION && input.operation !== EDITORIAL_OPERATION.FACT_CHECK)
        messages.push({
            role: "system",
            content: "Application output contract: return Article body Markdown only, or body Markdown in the structured proposal field. " +
                "The Article title is managed separately and is context only. Do not add a title, title label, Proposal heading, " +
                "response commentary, or a code fence wrapping the response. Preserve headings and code fences belonging to the source body.",
        });

    if (input.articleSelection && input.selectionContext)
        messages.push({ role: "user", content: formatSelectionContext(input.selectionContext) });

    if (input.articleSelection)
        return messages.map((message) => message.role === "system"
            ? { ...message, content: `${message.content}\n\n${input.selectionContextPolicy}` }
            : message);

    return messages;
}


function createSourceMessages(input: EditorialPromptInput): ApplicationResult<ModelMessage[]> {
    const skill = input.skill;
    if (skill?.execution.capability === "generate_proposal") {
        if (skill.execution.source === "author_or_article")
            return success(createTalkingPointsPrompt(input));

        if (skill.execution.operation === "thesis_to_narrative")
            return success(createNarrativeDraftPrompt(input));

        return success(skill.execution.resultPolicy === "verified_edit" ? createFlowRevisionPrompt(input) : createReplacementPrompt(input));
    }

    if (input.operation === EDITORIAL_OPERATION.THESIS_TO_NARRATIVE)
        return success(createNarrativeDraftPrompt(input));

    if (input.operation === EDITORIAL_OPERATION.STYLE_REVIEW)
        return createStyleReviewPrompt(input);

    if (input.operation === EDITORIAL_OPERATION.TRANSLATION)
        return createTranslationPrompt(input);

    return success(createFlowRevisionPrompt(input));
}
