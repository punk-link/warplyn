export interface AlternativeReview {
    content: string;
    title: string;
    language?: string;
    revision: string;
    suggestions: string[];
    selected?: string;
}
