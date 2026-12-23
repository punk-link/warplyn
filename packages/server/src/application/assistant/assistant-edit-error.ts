import { APPLICATION_ERROR } from "@skladno/shared";


export class AssistantEditError extends Error {
    readonly code: typeof APPLICATION_ERROR.ASSISTANT_EDIT_INVALID | typeof APPLICATION_ERROR.ASSISTANT_EDIT_CONFLICT;


    constructor(readonly kind: "invalid" | "conflict") {
        super(kind);
        this.code = kind === "invalid" ? APPLICATION_ERROR.ASSISTANT_EDIT_INVALID : APPLICATION_ERROR.ASSISTANT_EDIT_CONFLICT;
    }
}
