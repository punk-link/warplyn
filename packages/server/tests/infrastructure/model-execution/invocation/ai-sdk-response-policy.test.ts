import assert from "node:assert/strict";
import test from "node:test";
import { AI_PROVIDER } from "@skladno/shared";
import { createResponseProviderOptions, readResponseContinuation } from "../../../../src/infrastructure/model-execution/providers/ai-sdk-response-policy.js";
import { acceptsModelCompletion } from "../../../../src/application/model-execution/policies/model-execution-policy.js";

test(
    "storage gates continuation and preserves reasoning preferences",
    () => {
        const policy = { provider: AI_PROVIDER.OPENAI, storeResponses: false, previousResponseId: "synthetic", reasoningEffort: "low" as const };
        assert.deepEqual(createResponseProviderOptions(policy), { openai: { store: false, reasoningEffort: "low" } });
        assert.equal(readResponseContinuation(policy, { openai: { responseId: "synthetic" } }), undefined);
        const stored = { ...policy, storeResponses: true };
        assert.deepEqual(createResponseProviderOptions(stored), { openai: { store: true, previousResponseId: "synthetic", reasoningEffort: "low" } });
        assert.equal(readResponseContinuation(stored, { openai: { responseId: "synthetic" } }), "synthetic");
        assert.equal(readResponseContinuation(stored, { openai: { responseId: 1 } }), undefined);
    }
);

test(
    "other providers receive no OpenAI storage or continuation",
    () => {
        const policy = { provider: AI_PROVIDER.ANTHROPIC, storeResponses: true, previousResponseId: "synthetic" };
        assert.equal(createResponseProviderOptions(policy), undefined);
        assert.equal(readResponseContinuation(policy, { openai: { responseId: "synthetic" } }), undefined);
    }
);

test(
    "completion preserves accepted finish reasons",
    () => {
        for (const reason of ["stop", "tool-calls"])
            assert.equal(acceptsModelCompletion(reason), true);

        for (const reason of ["length", "content-filter", "error", "other", "unknown"])
            assert.equal(acceptsModelCompletion(reason), false);
    }
);
