

export interface ArticleRevision {
    id: string;
    articleId: string;
    content: string;
    createdAt: string;
    description?: string;
    provenance: Record<string, unknown>;
    restoredFromRevisionId?: string;
    titleGeneration?: { status: "generated"; title: string } | { status: "pending" | "insufficient-context" | "failed" };
}
