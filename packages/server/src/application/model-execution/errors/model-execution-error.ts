import type { ModelExecutionErrorCode } from "./model-execution-error-code.js";


export class ModelExecutionError extends Error {
    constructor(
        readonly code: ModelExecutionErrorCode,
        message: string,
    ) {
        super(message);
    }
}
