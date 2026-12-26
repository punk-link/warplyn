import { APPLICATION_ERROR, HTTP_STATUS } from "@skladno/shared";
import { ApplicationServiceError } from "../../application/errors/application-service-error.js";


export function readIdentifier(value: unknown): string {
    if (typeof value !== "string" || !value.trim())
        throw new ApplicationServiceError(APPLICATION_ERROR.INVALID_REQUEST, HTTP_STATUS.BAD_REQUEST);

    return value;
}
