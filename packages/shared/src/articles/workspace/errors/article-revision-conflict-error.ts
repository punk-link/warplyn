import type { Article } from "../../article/contracts/article.js";
import { APPLICATION_ERROR } from "../../../cross-cutting/errors/errors.js";


export class ArticleRevisionConflictError extends Error {
    readonly code = APPLICATION_ERROR.REVISION_CONFLICT;


    constructor(public readonly article: Article) {
        super("This article was changed by another save. Reload it and try again.");
        this.name = "ArticleRevisionConflictError";
    }
}
