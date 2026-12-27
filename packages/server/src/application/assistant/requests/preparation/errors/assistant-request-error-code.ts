import { APPLICATION_ERROR } from "@skladno/shared";

import { ApplicationServiceError } from "../../../../errors/application-service-error.js";
import { MODEL_EXECUTION_ERROR } from "../../../../model-execution/errors/model-execution-errors.js";
import { ModelExecutionError } from "../../../../model-execution/errors/model-execution-error.js";


export function getAssistantRequestErrorCode(error: unknown) {
    if (error instanceof ApplicationServiceError)
        return error.code;

    return error instanceof ModelExecutionError && error.code === MODEL_EXECUTION_ERROR.INCOMPLETE_STREAM
        ? APPLICATION_ERROR.EDITORIAL_STREAM_INCOMPLETE
        : APPLICATION_ERROR.EDITORIAL_PROVIDER_FAILED;
}
