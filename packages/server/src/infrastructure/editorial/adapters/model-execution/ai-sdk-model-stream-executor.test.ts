import assert from "node:assert/strict";
import test from "node:test";
import { MockLanguageModelV3 } from "ai/test";
import type { LanguageModelV3StreamPart } from "@ai-sdk/provider";
import { AiSdkModelStreamExecutor } from "../../../model-execution/ai-sdk-model-stream-executor.js";


function createModel(finish?: "stop" | "length") {
    return new MockLanguageModelV3({ doStream: {
        stream: new ReadableStream<LanguageModelV3StreamPart>({ start(controller) {
            controller.enqueue({ type: "text-start", id: "text" });
            controller.enqueue({ type: "text-delta", id: "text", delta: "Synthetic writing" });
            controller.enqueue({ type: "text-end", id: "text" });
            if (finish)
                controller.enqueue({ type: "finish", finishReason: { unified: finish, raw: undefined },
                    usage: { inputTokens: { total: 3, noCache: 3, cacheRead: 0, cacheWrite: 0 },
                        outputTokens: { total: 2, text: 2, reasoning: 0 } },
                    providerMetadata: { openai: { responseId: "synthetic-response" } } });

            controller.close();
        } }),
    } });
}


for (const reason of ["stop", "length"] as const) {
    test(`stream preserves ${reason} finish, continuation and usage`, async () => {
        const executor = new AiSdkModelStreamExecutor({ model: createModel(reason), prompt: "Synthetic request" },
            (metadata) => (metadata as { openai: { responseId: string } }).openai.responseId);
        const events = [];
        for await (const event of executor.stream(new AbortController().signal))
            events.push(event);

        assert.deepEqual(events, [{ type: "text", text: "Synthetic writing" }, {
            type: "finished", finishReason: reason, continuation: "synthetic-response",
            usage: { inputTokens: 3, outputTokens: 2, totalTokens: 5 },
        }]);
    });
}


test("a stream without finish cannot report completion", async () => {
    const executor = new AiSdkModelStreamExecutor({ model: createModel(), prompt: "Synthetic request" }, () => undefined);
    const events = [];
    try {
        for await (const event of executor.stream(new AbortController().signal))
            events.push(event);
    } catch (error) {
        assert.ok(error instanceof Error);
    }

    assert.equal(events.some((event) => event.type === "finished" && event.finishReason === "stop"), false);
});


test("an already cancelled stream cannot complete", async () => {
    const controller = new AbortController();
    controller.abort();
    const executor = new AiSdkModelStreamExecutor({ model: createModel("stop"), prompt: "Synthetic request" }, () => undefined);
    const events = [];
    for await (const event of executor.stream(controller.signal))
        events.push(event);

    assert.equal(events.some((event) => event.type === "finished"), false);
    assert.ok(events.some((event) => event.type === "aborted"));
});


test("provider stream errors cannot report completion", async () => {
    const failure = new Error("Synthetic provider failure");
    const model = new MockLanguageModelV3({ doStream: { stream: new ReadableStream<LanguageModelV3StreamPart>({
        start(controller) {
            controller.enqueue({ type: "error", error: failure });
            controller.close();
        },
    }) } });
    const executor = new AiSdkModelStreamExecutor({ model, prompt: "Synthetic request" }, () => undefined);
    const events = [];
    for await (const event of executor.stream(new AbortController().signal))
        events.push(event);

    assert.deepEqual(events, [{ type: "failed", error: failure }]);
});
