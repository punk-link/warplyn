import assert from "node:assert/strict";
import test from "node:test";
import { z } from "zod";
import { MockLanguageModelV3 } from "ai/test";
import { generated } from "../../../../test-support/effective-model-call-fixture-utils.js";
import { AiSdkTextModelExecutor } from "../../../model-execution/ai-sdk-text-model-executor.js";
import { AiSdkStructuredModelExecutor } from "../../../model-execution/ai-sdk-structured-model-executor.js";


test("text and structured execution preserve options, signal, finish and usage", async () => {
    const controller = new AbortController();
    const options = { openai: { store: false, reasoningEffort: "low" as const } };
    const model = new MockLanguageModelV3({ doGenerate: async (request) => {
        assert.equal(request.abortSignal, controller.signal);
        assert.deepEqual(request.providerOptions, options);
        assert.equal(request.maxOutputTokens, undefined);
        return generated('{"value":"synthetic"}');
    } });
    const text = await new AiSdkTextModelExecutor(model, options).generate({ prompt: "Synthetic request", signal: controller.signal });
    assert.equal(text.finishReason, "stop");
    assert.equal(text.text, '{"value":"synthetic"}');
    assert.deepEqual(text.usage, { inputTokens: 1, outputTokens: 1, totalTokens: 2 });
    const structured = await new AiSdkStructuredModelExecutor(model, options).generate({
        prompt: "Synthetic request", signal: controller.signal, schema: z.object({ value: z.string() }),
    });
    assert.equal(structured.finishReason, "stop");
    assert.deepEqual(structured.output, { value: "synthetic" });
    assert.deepEqual(structured.usage, text.usage);
});
