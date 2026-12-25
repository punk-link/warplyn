import assert from "node:assert/strict";
import test from "node:test";
import { APPLICATION_ERROR, EDITORIAL_ERROR_CATEGORY } from "@skladno/shared";

import { ModelExecutionError } from "../../../../src/application/model-execution/errors/model-execution-error.js";
import { MODEL_EXECUTION_ERROR } from "../../../../src/application/model-execution/errors/model-execution-errors.js";
import { mapEditorialFailure } from "../../../../src/application/editorial/streaming/editorial-failure-mapping.js";


// Product scenarios: editorial-workflows.assistant-stream-failure-safe
const privateFailureDataPattern = /private Article|credential sentinel/;


test(
    "normalized editorial failures retain the existing safe event and application error codes",
    () => {
        const cases = [
            [MODEL_EXECUTION_ERROR.INVALID_OUTPUT, EDITORIAL_ERROR_CATEGORY.INVALID_OUTPUT, APPLICATION_ERROR.EDITORIAL_PROVIDER_FAILED],
            [MODEL_EXECUTION_ERROR.INCOMPLETE_STREAM, EDITORIAL_ERROR_CATEGORY.MALFORMED_STREAM, APPLICATION_ERROR.EDITORIAL_STREAM_INCOMPLETE],
            [MODEL_EXECUTION_ERROR.NETWORK, EDITORIAL_ERROR_CATEGORY.NETWORK, APPLICATION_ERROR.EDITORIAL_PROVIDER_FAILED],
            [MODEL_EXECUTION_ERROR.PROVIDER, EDITORIAL_ERROR_CATEGORY.PROVIDER, APPLICATION_ERROR.EDITORIAL_PROVIDER_FAILED],
            [MODEL_EXECUTION_ERROR.SESSION_EXPIRED, EDITORIAL_ERROR_CATEGORY.SESSION_EXPIRED, APPLICATION_ERROR.EDITORIAL_PROVIDER_FAILED],
        ] as const;

        for (const [engineCode, category, errorCode] of cases)
            assert.deepEqual(mapEditorialFailure(new ModelExecutionError(engineCode, "private provider sentinel")), { code: category, errorCode });
    }
);


test(
    "unknown failures use a generic provider contract without exposing raw data",
    () => {
        const failure = mapEditorialFailure(new Error("private Article and credential sentinel"));

        assert.deepEqual(
            failure,
            {
                code: EDITORIAL_ERROR_CATEGORY.PROVIDER,
                errorCode: APPLICATION_ERROR.EDITORIAL_PROVIDER_FAILED,
            }
        );
        assert.doesNotMatch(JSON.stringify(failure), privateFailureDataPattern);
    }
);
