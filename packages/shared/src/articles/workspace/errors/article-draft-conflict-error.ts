import type { Article } from "../../article/contracts/article.js";
import type { ArticleDraft } from "../../draft/contracts/draft.js";
import { APPLICATION_ERROR } from "../../../cross-cutting/errors/errors.js";


export class ArticleDraftConflictError extends Error {
    readonly code = APPLICATION_ERROR.DRAFT_CONFLICT;


    constructor(
        public readonly article: Article,
        public readonly draft?: ArticleDraft,
    ) {
        super("This draft checkpoint was changed by another save. Reload it and try again.");
        this.name = "ArticleDraftConflictError";
    }
}
