export interface ArticleGeneratedMetadataStore {
    setGeneratedTitle(articleId: string, revisionId: string, title: string, expectedTitle?: string): boolean;
    setGeneratedRevisionDescription(articleId: string, revisionId: string, description: string): void;
}
