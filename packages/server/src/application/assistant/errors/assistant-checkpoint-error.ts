import { APPLICATION_ERROR } from "@skladno/shared";


export class AssistantCheckpointError extends Error {
    readonly code: typeof APPLICATION_ERROR.ASSISTANT_CHECKPOINT_INVALID | typeof APPLICATION_ERROR.ASSISTANT_CHECKPOINT_CONFLICT;


    constructor(readonly kind: "invalid" | "conflict") {
        super(kind);
        this.code = kind === "invalid" ? APPLICATION_ERROR.ASSISTANT_CHECKPOINT_INVALID : APPLICATION_ERROR.ASSISTANT_CHECKPOINT_CONFLICT;
    }
}
