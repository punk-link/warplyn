


export interface ProposalBase {
    articleId: string;
    content: string;
    revisionId: string;
    editorialArtifactId?: string;
    correctedFindingIds?: string[];
    accepted?: true;
    typography?: import("@skladno/shared").TypographyReview;
    recoveredAt?: string;
    acceptedReplacements?: Record<string, string>;
}
