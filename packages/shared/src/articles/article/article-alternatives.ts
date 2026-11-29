export type ArticleAlternativeKind = "title" | "opening" | "discussion";


export interface ArticleAlternativeReview extends ArticleAlternativesInput {
    requestId?: string;
    title: string;
    language?: string;
    suggestions: string[];
}


export interface ArticleAlternativesInput {
    kind: ArticleAlternativeKind;
    baseRevisionId: string;
    content: string;
}


export function isArticleAlternativesInput(value: unknown): value is ArticleAlternativesInput {
    return typeof value === "object" && value !== null &&
        "kind" in value && (value.kind === "title" || value.kind === "opening" || value.kind === "discussion") &&
        "baseRevisionId" in value && typeof value.baseRevisionId === "string" &&
        "content" in value && typeof value.content === "string" && value.content.length > 0 && value.content.length <= 100000;
}
