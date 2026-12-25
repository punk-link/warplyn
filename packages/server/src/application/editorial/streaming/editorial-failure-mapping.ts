import {
    APPLICATION_ERROR, EDITORIAL_ERROR_CATEGORY,
    type EditorialEvent,
} from "@skladno/shared";

import { ApplicationServiceError } from "../../errors/application-service-error.js";
import { MODEL_EXECUTION_ERROR } from "../../model-execution/errors/model-execution-errors.js";
import { ModelExecutionError } from "../../model-execution/errors/model-execution-error.js";


type EditorialFailure = Pick<Extract<EditorialEvent, { type: "error" }>, "code" | "errorCode">;


const categoryByEngineError = {
    [MODEL_EXECUTION_ERROR.INVALID_OUTPUT]: EDITORIAL_ERROR_CATEGORY.INVALID_OUTPUT,
    [MODEL_EXECUTION_ERROR.INCOMPLETE_STREAM]: EDITORIAL_ERROR_CATEGORY.MALFORMED_STREAM,
    [MODEL_EXECUTION_ERROR.NETWORK]: EDITORIAL_ERROR_CATEGORY.NETWORK,
    [MODEL_EXECUTION_ERROR.PROVIDER]: EDITORIAL_ERROR_CATEGORY.PROVIDER,
    [MODEL_EXECUTION_ERROR.SESSION_EXPIRED]: EDITORIAL_ERROR_CATEGORY.SESSION_EXPIRED,
} as const satisfies Record<ModelExecutionError["code"], EditorialFailure["code"]>;


export function mapEditorialFailure(error: unknown): EditorialFailure {
    if (error instanceof ApplicationServiceError)
        return {
            code: error.code === APPLICATION_ERROR.EDITORIAL_CONFIGURATION_MISSING
                ? EDITORIAL_ERROR_CATEGORY.CONFIGURATION
                : EDITORIAL_ERROR_CATEGORY.INVALID_OUTPUT,
            errorCode: error.code,
        };

    if (error instanceof ModelExecutionError)
        return {
            code: categoryByEngineError[error.code],
            errorCode: error.code === MODEL_EXECUTION_ERROR.INCOMPLETE_STREAM
                ? APPLICATION_ERROR.EDITORIAL_STREAM_INCOMPLETE
                : APPLICATION_ERROR.EDITORIAL_PROVIDER_FAILED,
        };

    return {
        code: EDITORIAL_ERROR_CATEGORY.PROVIDER,
        errorCode: APPLICATION_ERROR.EDITORIAL_PROVIDER_FAILED,
    };
}
