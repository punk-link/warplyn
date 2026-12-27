import type { LanguageModelV3CallOptions, LanguageModelV4CallOptions } from "@ai-sdk/provider";


const minimumExcerptLength = 12;
const minimumExcerptContentTerms = 2;
const maximumExcerptLength = 80;
const nonWordCharacterPattern = /[^\p{Letter}\p{Number}]+/gu;
const repeatedWhitespacePattern = /\s+/gu;
const ignoredTerms = new Set(
    [
        "about",
        "after",
        "again",
        "against",
        "also",
        "and",
        "article",
        "are",
        "because",
        "been",
        "before",
        "being",
        "between",
        "but",
        "can",
        "could",
        "did",
        "does",
        "doing",
        "down",
        "during",
        "each",
        "for",
        "from",
        "had",
        "has",
        "have",
        "here",
        "into",
        "its",
        "just",
        "more",
        "most",
        "other",
        "our",
        "out",
        "over",
        "same",
        "she",
        "should",
        "some",
        "such",
        "than",
        "that",
        "the",
        "their",
        "them",
        "then",
        "there",
        "these",
        "they",
        "this",
        "those",
        "through",
        "under",
        "until",
        "very",
        "was",
        "were",
        "what",
        "when",
        "where",
        "which",
        "while",
        "who",
        "will",
        "with",
        "would",
        "you",
        "your"
    ]
);


export function containsArticleLeak(article: string, request: LanguageModelV3CallOptions | LanguageModelV4CallOptions): boolean {
    const normalizedArticle = normalize(article);
    const serializedRequest = normalize(JSON.stringify(request));
    if (containsExcerpt(normalizedArticle, serializedRequest))
        return true;

    const articleTerms = new Set(extractContentTerms(normalizedArticle));
    const requestTerms = new Set(extractContentTerms(serializedRequest));
    let sharedTerms = 0;
    for (const term of articleTerms) {
        if (requestTerms.has(term) && ++sharedTerms >= 3)
            return true;
    }

    return false;
}


export function containsUnauthorizedArticleLeak(
    article: string,
    request: LanguageModelV4CallOptions,
    authorizedContext: readonly string[],
    distinctiveMarkers: readonly string[]
): boolean {
    const unauthorizedArticle = removeAuthorizedContext(article, authorizedContext);
    if (!unauthorizedArticle.trim())
        return false;

    const normalizedArticle = normalize(unauthorizedArticle);
    const normalizedRequest = normalize(JSON.stringify(request));
    if (distinctiveMarkers.some(
        (marker) => normalizedArticle.includes(normalize(marker)) &&
        normalizedRequest.includes(normalize(marker))
    ))
        return true;

    return containsArticleLeak(unauthorizedArticle, request);
}


function removeAuthorizedContext(article: string, authorizedContext: readonly string[]): string {
    const characters = article.split("");
    for (const context of authorizedContext) {
        if (!context)
            continue;

        let start = article.indexOf(context);
        while (start >= 0) {
            for (let index = start; index < start + context.length; index++)
                characters[index] = " ";

            start = article.indexOf(context, start + context.length);
        }
    }

    return characters.join("");
}


function containsExcerpt(article: string, request: string): boolean {
    const articleWords = article.split(" ");
    const paddedRequest = ` ${request} `;
    return articleWords.some((_, start) => hasMatchingExcerptAtStart(articleWords, paddedRequest, start));
}


function hasMatchingExcerptAtStart(articleWords: readonly string[], paddedRequest: string, start: number): boolean {
    const contentTerms = new Set<string>();
    for (let end = start; end < articleWords.length; end++) {
        addContentTerm(contentTerms, articleWords[end]);
        const excerpt = articleWords.slice(start, end + 1).join(" ");
        if (excerpt.length > maximumExcerptLength)
            return false;

        if (isMatchingExcerpt(excerpt, contentTerms, paddedRequest))
            return true;
    }

    return false;
}


function addContentTerm(contentTerms: Set<string>, word: string): void {
    const term = stemTerm(word);
    if (term.length >= 4 && !ignoredTerms.has(term))
        contentTerms.add(term);
}


function isMatchingExcerpt(excerpt: string, contentTerms: ReadonlySet<string>, paddedRequest: string): boolean {
    return excerpt.length >= minimumExcerptLength && contentTerms.size >= minimumExcerptContentTerms &&
        paddedRequest.includes(` ${excerpt} `);
}


function extractContentTerms(value: string): string[] {
    return value.split(" ").map(stemTerm).filter((term) => term.length >= 4 && !ignoredTerms.has(term));
}


function stemTerm(value: string): string {
    if (value.length > 6 && value.endsWith("ing"))
        return value.slice(0, -3);

    if (value.length > 5 && value.endsWith("ed"))
        return value.slice(0, -2);

    if (value.length > 4 && value.endsWith("s"))
        return value.slice(0, -1);

    return value;
}


function normalize(value: string): string {
    return value.normalize("NFKC").toLocaleLowerCase("en")
        .replace(nonWordCharacterPattern, " ").trim().replace(repeatedWhitespacePattern, " ");
}
