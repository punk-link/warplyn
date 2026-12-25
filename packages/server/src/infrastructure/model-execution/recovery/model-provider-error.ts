import { MODEL_EXECUTION_ERROR } from "../../../application/model-execution/errors/model-execution-errors.js";
import { ModelExecutionError } from "../../../application/model-execution/errors/model-execution-error.js";
import { classifyModelFailure } from "./model-failure-classifier.js";


export function createProviderError(error: unknown, hadPreviousResponseId: boolean): ModelExecutionError {
    const classification = classifyModelFailure(error, { hadPreviousResponseId });
    const code = getPublicErrorCode(classification.category);

    return new ModelExecutionError(code, code);
}


function getPublicErrorCode(category: ReturnType<typeof classifyModelFailure>["category"]): ModelExecutionError["code"] {
    switch (category) {
        case "network":
            return MODEL_EXECUTION_ERROR.NETWORK;
        case "invalid_output":
            return MODEL_EXECUTION_ERROR.INVALID_OUTPUT;
        case "incomplete_stream":
            return MODEL_EXECUTION_ERROR.INCOMPLETE_STREAM;
        case "session_expired":
            return MODEL_EXECUTION_ERROR.SESSION_EXPIRED;
        default:
            return MODEL_EXECUTION_ERROR.PROVIDER;
    }
}
