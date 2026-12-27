import assert from "node:assert/strict";
import test from "node:test";
import { APPLICATION_ERROR, HTTP_STATUS } from "@skladno/shared";
import { failure, success } from "../../../src/application/errors/application-result.js";
import { ApplicationServiceError } from "../../../src/application/errors/application-service-error.js";
import { unwrapApplicationResult } from "../../../src/application/errors/unwrap-application-result.js";


test(
    "result compatibility preserves semantic status and safe error parameters",
    () => {
        assert.equal(unwrapApplicationResult(success(42)), 42);
        const cases = [
            ["invalid", HTTP_STATUS.BAD_REQUEST],
            ["conflict", HTTP_STATUS.CONFLICT],
            ["not-found", HTTP_STATUS.NOT_FOUND],
            ["unavailable", HTTP_STATUS.INTERNAL_SERVER_ERROR],
        ] as const;
        for (const [kind, status] of cases)
            assert.throws(
                () => unwrapApplicationResult(failure(APPLICATION_ERROR.INVALID_REQUEST, kind, { count: 2 })),
                (error: unknown) => error instanceof ApplicationServiceError && error.status === status &&
                error.code === APPLICATION_ERROR.INVALID_REQUEST && error.parameters?.count === 2
            );
    }
);
