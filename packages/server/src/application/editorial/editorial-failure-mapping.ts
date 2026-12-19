import {
    APPLICATION_ERROR, EDITORIAL_ERROR_CATEGORY,
    type EditorialEvent,
} from "@skladno/shared";

import { ApplicationServiceError } from "../errors/application-service-error.js";
import { EDITORIAL_ENGINE_ERROR } from "./engine/editorial-engine-errors.js";
import { EditorialEngineError } from "./engine/editorial-engine-error.js";


type EditorialFailure = Pick<Extract<EditorialEvent, { type: "error" }>, "code" | "errorCode">;


const categoryByEngineError = {
    [EDITORIAL_ENGINE_ERROR.INVALID_OUTPUT]: EDITORIAL_ERROR_CATEGORY.INVALID_OUTPUT,
    [EDITORIAL_ENGINE_ERROR.INCOMPLETE_STREAM]: EDITORIAL_ERROR_CATEGORY.MALFORMED_STREAM,
    [EDITORIAL_ENGINE_ERROR.NETWORK]: EDITORIAL_ERROR_CATEGORY.NETWORK,
    [EDITORIAL_ENGINE_ERROR.PROVIDER]: EDITORIAL_ERROR_CATEGORY.PROVIDER,
    [EDITORIAL_ENGINE_ERROR.SESSION_EXPIRED]: EDITORIAL_ERROR_CATEGORY.SESSION_EXPIRED,
} as const satisfies Record<EditorialEngineError["code"], EditorialFailure["code"]>;


export function mapEditorialFailure(error: unknown): EditorialFailure {
    if (error instanceof ApplicationServiceError)
        return {
            code: error.code === APPLICATION_ERROR.EDITORIAL_CONFIGURATION_MISSING
                ? EDITORIAL_ERROR_CATEGORY.CONFIGURATION
                : EDITORIAL_ERROR_CATEGORY.INVALID_OUTPUT,
            errorCode: error.code,
        };

    if (error instanceof EditorialEngineError)
        return {
            code: categoryByEngineError[error.code],
            errorCode: error.code === EDITORIAL_ENGINE_ERROR.INCOMPLETE_STREAM
                ? APPLICATION_ERROR.EDITORIAL_STREAM_INCOMPLETE
                : APPLICATION_ERROR.EDITORIAL_PROVIDER_FAILED,
        };

    return {
        code: EDITORIAL_ERROR_CATEGORY.PROVIDER,
        errorCode: APPLICATION_ERROR.EDITORIAL_PROVIDER_FAILED,
    };
}
