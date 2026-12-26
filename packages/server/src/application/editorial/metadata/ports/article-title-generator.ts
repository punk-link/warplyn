export interface ArticleTitleGenerator {
    alternatives?(
        input: import("@skladno/shared").ArticleAlternativesInput & {
            title: string; language?: string; style?: import("../../contracts/alternative-style-guidance.js").AlternativeStyleGuidance;
            authorInstructions?: string;
        },
        signal: AbortSignal
    ): Promise<string[]>;
    generate(content: string, signal: AbortSignal, language?: string): Promise<string>;
}
