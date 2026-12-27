


export interface EvaluationContextExpectation {
    initialArticleTextIncluded: boolean;
    articleReadAttempts: number;
    selectionReads: number;
    selectionSource?: string;
    selectionReadOnlyContext?: string;
    generation?: { source: string; selection: boolean };
}
