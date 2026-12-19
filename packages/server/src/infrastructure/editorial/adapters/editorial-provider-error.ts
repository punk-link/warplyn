import { EDITORIAL_ENGINE_ERROR } from "../../../application/editorial/engine/editorial-engine-errors.js";
import { EditorialEngineError } from "../../../application/editorial/engine/editorial-engine-error.js";
import { classifyModelFailure } from "./model-failure-classifier.js";


export function createProviderError(error: unknown, hadPreviousResponseId: boolean): EditorialEngineError {
    const classification = classifyModelFailure(error, { hadPreviousResponseId });
    const code = getPublicErrorCode(classification.category);

    return new EditorialEngineError(code, code);
}


function getPublicErrorCode(category: ReturnType<typeof classifyModelFailure>["category"]): EditorialEngineError["code"] {
    switch (category) {
        case "network":
            return EDITORIAL_ENGINE_ERROR.NETWORK;
        case "invalid_output":
            return EDITORIAL_ENGINE_ERROR.INVALID_OUTPUT;
        case "incomplete_stream":
            return EDITORIAL_ENGINE_ERROR.INCOMPLETE_STREAM;
        case "session_expired":
            return EDITORIAL_ENGINE_ERROR.SESSION_EXPIRED;
        default:
            return EDITORIAL_ENGINE_ERROR.PROVIDER;
    }
}
