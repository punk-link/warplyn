export interface ArticleTitleGenerator {
    alternatives?(input: import("@skladno/shared").ArticleAlternativesInput & { title: string; language?: string }, signal: AbortSignal): Promise<string[]>;
    generate(content: string, signal: AbortSignal, language?: string): Promise<string>;
}
