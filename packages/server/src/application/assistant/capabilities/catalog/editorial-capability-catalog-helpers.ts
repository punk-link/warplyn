import { APPLICATION_ERROR, EDITORIAL_OPERATION, type Article, type EditorialOperation } from "@skladno/shared";

import { failure, success, type ApplicationResult } from "../../../errors/application-result.js";
import type { ArticleCatalog as ArticleService } from "./article-catalog.js";
import type { EditorialCapabilityContext } from "../definitions/editorial-capability-context.js";
import type { EditorialOperationClassification } from "../definitions/editorial-operation-classification.js";
import type { EditorialCapabilityStreamContext } from "../definitions/editorial-capability-stream-context.js";
import { EDITORIAL_CAPABILITY } from "../definitions/editorial-capability-id.js";


export function getCurrentArticle(articles: ArticleService, context: EditorialCapabilityContext): ApplicationResult<Article> {
    const article = articles.getArticle(context.articleId);
    if (!article)
        return failure(APPLICATION_ERROR.ARTICLE_NOT_FOUND, "not-found");

    if (article.currentRevisionId !== context.baseRevisionId)
        return failure(APPLICATION_ERROR.REVISION_CONFLICT, "conflict");

    return success(article);
}


export function getEditorialOperationFor(input: EditorialCapabilityStreamContext): ApplicationResult<EditorialOperation> {
    switch (input.capability) {
        case EDITORIAL_CAPABILITY.GENERATE_PROPOSAL:
            if (input.editorial.operation === EDITORIAL_OPERATION.THESIS_TO_NARRATIVE || input.editorial.operation === EDITORIAL_OPERATION.FLOW_REVISION)
                return success(input.editorial.operation);

            return failure(APPLICATION_ERROR.INVALID_REQUEST);
        case EDITORIAL_CAPABILITY.GENERATE_FINDING_CORRECTIONS:
            return success(EDITORIAL_OPERATION.FLOW_REVISION);
        case EDITORIAL_CAPABILITY.FACT_CHECK:
            return success(EDITORIAL_OPERATION.FACT_CHECK);
        case EDITORIAL_CAPABILITY.STYLE_REVIEW:
            return success(EDITORIAL_OPERATION.STYLE_REVIEW);
        case EDITORIAL_CAPABILITY.TRANSLATE:
            if (!input.article.targetLanguage?.trim())
                return failure(APPLICATION_ERROR.TARGET_LANGUAGE_REQUIRED);

            return success(EDITORIAL_OPERATION.TRANSLATION);
    }
}


export function calculateClassificationRank(query: string, entry: EditorialOperationClassification): number {
    const letterPattern = /[^\p{L}\p{N}]+/u;
    const splitIntoWords = (value: string): readonly string[] => value.toLowerCase().split(letterPattern).filter((word) => word.length > 1);
    const words = splitIntoWords(query);
    const queryWords = new Set(words);
    const phrase = ` ${words.join(" ")} `;
    const explicitExclusion = entry.kind === "excluded" &&
        entry.aliases.some((alias) => phrase.includes(` ${splitIntoWords(alias).join(" ")} `));
    const score = splitIntoWords([entry.id, entry.outcome, ...entry.aliases, entry.reason ?? ""].join(" "))
        .reduce((total, word) => total + (queryWords.has(word) ? 1 : 0), 0);

    return explicitExclusion ? Number.MAX_SAFE_INTEGER : score;
}


export function getStreamToolInput(input: EditorialCapabilityStreamContext): Readonly<Record<string, string>> {
    if (input.capability === EDITORIAL_CAPABILITY.GENERATE_PROPOSAL)
        return { operation: input.editorial.operation ?? "" };

    if (input.capability === EDITORIAL_CAPABILITY.GENERATE_FINDING_CORRECTIONS)
        return { findingIds: input.factChecking?.findingIds ?? "" };

    if (input.capability === EDITORIAL_CAPABILITY.TRANSLATE)
        return { targetLanguage: input.article.targetLanguage ?? "" };

    return {};
}


export function createEditorialRequest(input: EditorialCapabilityStreamContext, operation: EditorialOperation) {
    const factChecking = createEditorialFactCheckingContext(input);
    return {
        requestId: input.requestId,
        ...(input.styleContext ? { styleContext: input.styleContext } : {}),
        articleContext: createEditorialArticleContext(input),
        editorial: {
            operation,
            authorContext: input.editorial.authorContext,
            editorNoteGuidance: input.editorial.editorNoteGuidance,
            ...(input.editorial.skillId ? { skillId: input.editorial.skillId } : {}),
            ...(input.editorial.skill ? { skill: input.editorial.skill } : {}),
        },
        ...(factChecking ? { factChecking } : {}),
    };
}


function createEditorialArticleContext(input: EditorialCapabilityStreamContext) {
    const targetLanguage = input.article.targetLanguage?.trim();
    return {
        articleId: input.context.articleId,
        ...(input.article.targetArticleCharacterLimit ? { targetArticleCharacterLimit: input.article.targetArticleCharacterLimit } : {}),
        ...(targetLanguage ? { targetLanguage } : {}),
        ...(input.article.content !== undefined ? { content: input.article.content } : {}),
        ...(input.article.selection ? { selection: true } : {}),
        ...(input.article.selectionContext ? { selectionContext: input.article.selectionContext } : {}),
        ...(input.article.surroundingCharacterCount !== undefined ? { surroundingCharacterCount: input.article.surroundingCharacterCount } : {}),
    };
}


function createEditorialFactCheckingContext(input: EditorialCapabilityStreamContext) {
    if (input.capability === EDITORIAL_CAPABILITY.GENERATE_FINDING_CORRECTIONS)
        return {
            ...(input.factChecking?.skipClaim ? { skipClaim: input.factChecking.skipClaim } : {}),
            correctionSelection: {
                expectedRevisionId: input.context.baseRevisionId,
                occurrenceIds: input.factChecking!.findingIds!.split(",").map((id) => id.trim()),
            },
        };

    return input.factChecking?.skipClaim ? { skipClaim: input.factChecking.skipClaim } : undefined;
}
