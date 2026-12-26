export class ReleaseReviewIncompleteError extends Error {
    constructor() {
        super("Release evidence review was incomplete.");
        this.name = "ReleaseReviewIncompleteError";
    }
}
