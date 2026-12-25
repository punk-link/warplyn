import assert from "node:assert/strict";
import test from "node:test";
import { MockLanguageModelV3 } from "ai/test";

import { defaultModelExecutionPolicy } from "@skladno/shared";
import {
    createAiSdkGenerationOptions,
    createAiSdkTimeout,
    createAiSdkTotalTimeout,
} from "../../../../src/infrastructure/model-execution/providers/ai-sdk-provider.js";


test(
    "the provider adapter maps timeout policy and disables SDK retries",
    () => {
        const model = new MockLanguageModelV3({});
        const options = createAiSdkGenerationOptions(
            {
                model,
                signal: new AbortController().signal,
                executionPolicy: {
                    ...defaultModelExecutionPolicy,
                    firstTokenTimeoutMs: null,
                    streamInactivityTimeoutMs: 12_000,
                    maxRetries: 4,
                },
            }
        );

        assert.equal(options.maxRetries, 0);
        assert.deepEqual(options.timeout, { chunkMs: 12_000 });
    }
);


test(
    "both stream timeout limits can be disabled",
    () => {
        assert.equal(
            createAiSdkTimeout(
                {
                    ...defaultModelExecutionPolicy,
                    firstTokenTimeoutMs: null,
                    streamInactivityTimeoutMs: null,
                }
            ),
            undefined
        );
    }
);


test(
    "non-streaming generation uses a per-call total deadline",
    () => {
        const model = new MockLanguageModelV3({});
        const options = createAiSdkGenerationOptions(
            {
                model,
                signal: new AbortController().signal,
                executionPolicy: { ...defaultModelExecutionPolicy, firstTokenTimeoutMs: 45_000 },
                streaming: false,
            }
        );

        assert.equal(options.maxRetries, 0);
        assert.deepEqual(options.timeout, { totalMs: 45_000 });
        assert.equal(createAiSdkTotalTimeout({ ...defaultModelExecutionPolicy, firstTokenTimeoutMs: null }), undefined);
    }
);
