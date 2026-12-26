import { APPLICATION_ERROR, HTTP_STATUS } from "@skladno/shared";
import { ApplicationServiceError } from "../../application/errors/application-service-error.js";


export function readSingleArgument(args: readonly unknown[]): unknown {
    if (args.length !== 1)
        throw new ApplicationServiceError(APPLICATION_ERROR.INVALID_REQUEST, HTTP_STATUS.BAD_REQUEST);

    return args[0];
}
