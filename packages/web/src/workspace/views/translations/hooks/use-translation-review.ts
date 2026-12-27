import { getPublishingLength } from "@skladno/shared";

import { getProviderLanguageName } from "../../../state/editorial/editorial-language.js";


import { splitTranslationParagraphs } from "../translation-paragraphs.js";
import { useTranslationResultSelection } from "../translation-result-selection.js";


import type { TranslationsActions } from "../contracts/translations-view-actions.js";
import type { TranslationsData } from "../contracts/translations-view-data.js";


function getChangedProtectedSpans(content: string, protectedSpans: readonly string[]): string[] {
    const expectedCounts = new Map<string, number>();
    for (const span of protectedSpans)
        expectedCounts.set(span, (expectedCounts.get(span) ?? 0) + 1);

    return [...expectedCounts].flatMap(([span, expected]) => content.split(span).length - 1 === expected ? [] : [span]);
}


export function useTranslationReview(data: TranslationsData, actions: TranslationsActions) {
    const { article, linkedTranslations = [], translations = [], stale, selectedTargetLanguage, sourceContent = article.currentRevision.content } = data;
    const { selectTargetLanguage } = actions;
    const languages = [
        ...new Set(
            [
                ...translations.map((result) => result.metadata.targetLanguage),
                ...linkedTranslations.map((linked) => getProviderLanguageName(linked.language ?? "")),
            ]
        ),
    ];
    const { translation, language, results, selectResult } = useTranslationResultSelection(
        translations,
        selectedTargetLanguage,
        selectTargetLanguage,
        languages,
    );
    const linkedTranslation = linkedTranslations.find((linked) => getProviderLanguageName(linked.language ?? "") === language);
    const selectedStale =
        stale ||
        sourceContent !== article.currentRevision.content ||
        Boolean(translation && translation.baseRevisionId !== article.currentRevisionId);

    const content = translationReviewContent(data, translation);

    return {
        selection: { translation, language, languages, results, selectResult, linkedTranslation, selectedStale },
        body: content.body,
        guidance: content.guidance,
    };
}


export type TranslationReview = ReturnType<typeof useTranslationReview>;


function translationReviewContent(data: TranslationsData, translation: ReturnType<typeof useTranslationResultSelection>["translation"]) {
    const { article, sourceArticle, publishProfile } = data;
    const source = sourceArticle ?? article;
    const translatedContent = translation?.content ?? (sourceArticle ? article.currentRevision.content : undefined);
    const targetLanguage = getProviderLanguageName(translation?.metadata.targetLanguage ?? article.language ?? "");
    const protectedSpans = translation?.metadata.protectedSpans;
    const sourceParagraphs = splitTranslationParagraphs(source.currentRevision.content, protectedSpans);
    const translatedParagraphs = translatedContent ? splitTranslationParagraphs(translatedContent, protectedSpans) : [];
    const paragraphCount = Math.max(sourceParagraphs.length, translatedParagraphs.length);
    const publishingGuidance = translatedContent && publishProfile
        ? { length: getPublishingLength(translatedContent, publishProfile), profile: publishProfile }
        : undefined;
    const protectedSpanWarnings = translation ? getChangedProtectedSpans(translation.content, translation.metadata.protectedSpans) : [];
    const protectedSpansValid = protectedSpanWarnings.length === 0;

    return {
        body: {
            source,
            translatedContent,
            targetLanguage,
            sourceParagraphs,
            translatedParagraphs,
            paragraphCount,
            translation,
            protectedSpanWarnings,
        },
        guidance: { publishingGuidance, protectedSpansValid },
    };
}
