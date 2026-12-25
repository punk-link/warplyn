import type { ArticleTypography, StyleCorpus } from "@skladno/shared";
import type { ApplicationResult } from "../../../errors/application-result.js";


export interface StyleCorpusManager {
    get(): StyleCorpus;
    getArticleTypography(articleId: string): ArticleTypography | undefined;
    getArticleRules(articleId: string): string;
    setArticleRules(articleId: string, rules: string): string;
    includeArticleRevision(articleId: string, revisionId: string): ApplicationResult<StyleCorpus>;
    rebuild(): StyleCorpus;
}
