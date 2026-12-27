import type { StyleProfile, StyleProfileRules, StyleTrait } from "@skladno/shared";

import { getCurrentTimestamp } from "../repository-utils.js";


export function createStyleProfile(items: { id: string; content: string }[], rules: StyleProfileRules, version: number): StyleProfile {
    const content = items.map((item) => item.content).join("\n");
    const traits = describeCorpusStyle(content);
    const phrasesToAvoid = findRepeatedPhrases(content);
    const characterCount = content.length;
    const confidence = getProfileConfidence(items.length, characterCount);

    return {
        version,
        corpusItemCount: items.length,
        characterCount,
        confidence,
        traits: items.length ? traits : [],
        phrasesToAvoid,
        contributorIds: items.map((item) => item.id),
        rules,
        updatedAt: getCurrentTimestamp()
    };
}


function describeCorpusStyle(content: string): StyleTrait[] {
    const punctuationPattern = /[.!?]+/;
    const sentences = content.split(punctuationPattern).map((sentence) => sentence.trim()).filter(Boolean);
    const corpusWordPattern = /[\p{L}\p{N}]+(?:['’][\p{L}]+)?/gu;
    const words = content.match(corpusWordPattern) ?? [];
    const paragraphBoundaryPattern = /\n\s*\n/;
    const paragraphs = content.split(paragraphBoundaryPattern).map((paragraph) => paragraph.trim()).filter(Boolean);
    const averageSentenceWords = averageWordsPerSentence(words.length, sentences.length);
    const firstPersonPronounPattern = /\b(I|we|my|our|I’m|we’re|I’ve|we’ve)\b/giu;
    const firstPerson = (content.match(firstPersonPronounPattern) ?? []).length;
    const contractionPattern = /\b[\p{L}]+['’][\p{L}]+\b/gu;
    const contractions = (content.match(contractionPattern) ?? []).length;
    const howeverThereforeExamplePattern = /\b(however|therefore|for example|for instance|meanwhile|instead|because|although|finally|first|second)\b/giu;
    const transitionCount = (content.match(howeverThereforeExamplePattern) ?? []).length;

    return createStyleTraits(
        {
            firstPerson,
            averageSentenceWords,
            sentenceCount: sentences.length,
            paragraphCount: paragraphs.length,
            contractions,
            transitionCount
        }
    );
}


function findRepeatedPhrases(content: string): string[] {
    // ponytail: O(n²) phrase counting is bounded by the local corpus; add a frequency map if profiles grow materially.
    const repeatedThreeWordPhrasePattern = /\b([\p{L}]+\s+[\p{L}]+\s+[\p{L}]+)\b/gu;

    return [...content.toLowerCase().matchAll(repeatedThreeWordPhrasePattern)]
        .map((match) => match[1]!)
        .filter((phrase, index, phrases) => phrases.indexOf(phrase) === index && phrases.filter((item) => item === phrase).length >= 2)
        .slice(0, 5);
}


function createStyleTraits(
    metrics: {
        firstPerson: number;
        averageSentenceWords: number;
        sentenceCount: number;
        paragraphCount: number;
        contractions: number;
        transitionCount: number;
    }
): StyleTrait[] {
    return [
        {
            id: "voice",
            label: metrics.firstPerson > 0 ? "personal author presence" : "impersonal explanatory voice",
            evidence: `${metrics.firstPerson} first-person references in the local corpus.`
        },
        {
            id: "rhythm",
            label: getRhythmLabel(metrics.averageSentenceWords),
            evidence: `Average sentence length: ${Math.round(metrics.averageSentenceWords)} words across ${metrics.sentenceCount} sentences.`
        },
        {
            id: "structure",
            label: metrics.paragraphCount >= 4 && metrics.paragraphCount / Math.max(metrics.sentenceCount, 1) >= .2
                ? "frequent paragraph breaks" : "developed paragraphs",
            evidence: `${metrics.paragraphCount} paragraphs across ${metrics.sentenceCount} sentences.`
        },
        {
            id: "vocabulary",
            label: metrics.contractions > 0 ? "conversational contractions" : "formal, expanded phrasing",
            evidence: `${metrics.contractions} contractions in the local corpus.`
        },
        {
            id: "transitions",
            label: metrics.transitionCount > 0 ? "uses explicit transitions" : "uses few explicit transitions",
            evidence: `${metrics.transitionCount} transition markers in the local corpus.`
        }
    ];
}


function averageWordsPerSentence(words: number, sentences: number): number {
    return sentences === 0 ? 0 : words / sentences;
}


function getRhythmLabel(averageSentenceWords: number): string {
    if (averageSentenceWords <= 14)
        return "compact sentences";

    if (averageSentenceWords >= 24)
        return "long, developed sentences";

    return "moderate sentence length";
}


function getProfileConfidence(itemCount: number, characterCount: number): StyleProfile["confidence"] {
    if (itemCount >= 5 && characterCount >= 12_000)
        return "high";

    if (itemCount >= 2 && characterCount >= 3_000)
        return "medium";

    return "low";
}
