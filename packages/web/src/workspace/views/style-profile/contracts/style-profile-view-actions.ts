export interface StyleProfileViewActions {
    scopedTypography?: {
        save: (input: import("@skladno/shared").TypographyConfigurationUpdate) => Promise<void>;
        getArticle: (articleId: string) => Promise<import("@skladno/shared").ArticleTypography | undefined>;
    };
    add: (name: string | undefined, content: string, origin?: "import") => Promise<void>;
    remove: (id: string) => Promise<void>;
    setIncluded: (id: string, included: boolean) => Promise<void>;
    setRules: (rules: string) => Promise<void>;
    rebuild: () => Promise<void>;
    getArticleRules: (articleId: string) => Promise<string>;
    setArticleRules: (articleId: string, rules: string) => Promise<string>;
    snapshotArticleRevision?: (articleId: string, revisionId: string) => Promise<void>;
    typography?: {
        save: (rules: import("@skladno/shared").TypographyRule[]) => Promise<void>;
        check: () => Promise<void>;
        openProposal: () => void;
    };
}
