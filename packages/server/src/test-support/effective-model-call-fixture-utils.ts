import type {
    LanguageModelV3CallOptions, LanguageModelV3GenerateResult, LanguageModelV3StreamPart, LanguageModelV3StreamResult,
    LanguageModelV4CallOptions,
} from "@ai-sdk/provider";
import { normalizeModelCallFixtureData } from "./model-call-fixture-normalization.js";


const usage = {
    inputTokens: { total: 1, noCache: 1, cacheRead: 0, cacheWrite: 0 },
    outputTokens: { total: 1, text: 1, reasoning: 0 },
};


export function projectCall(call: LanguageModelV3CallOptions | LanguageModelV4CallOptions): Record<string, unknown> {
    const completeCall = { ...call, abortSignal: call.abortSignal ? { present: true } : undefined };
    return normalizeModelCallFixtureData(JSON.parse(JSON.stringify(completeCall)) as Record<string, unknown>) as Record<string, unknown>;
}


export function generated(text: string): LanguageModelV3GenerateResult {
    return {
        content: [{ type: "text", text }],
        finishReason: { unified: "stop", raw: undefined },
        usage,
        warnings: [],
    };
}


export function textStream(text: string): LanguageModelV3StreamResult {
    return {
        stream: new ReadableStream<LanguageModelV3StreamPart>(
            {
                start(controller) {
                    controller.enqueue({ type: "text-start", id: "synthetic-text" });
                    controller.enqueue({ type: "text-delta", id: "synthetic-text", delta: text });
                    controller.enqueue({ type: "text-end", id: "synthetic-text" });
                    controller.enqueue({ type: "finish", finishReason: { unified: "stop", raw: undefined }, usage });
                    controller.close();
                },
            }
        )
    };
}


export function toolCallStream(id: string, toolName: string, input: Record<string, string>): LanguageModelV3StreamResult {
    return {
        stream: new ReadableStream<LanguageModelV3StreamPart>(
            {
                start(controller) {
                    controller.enqueue({ type: "tool-call", toolCallId: id, toolName, input: JSON.stringify(input) });
                    controller.enqueue({ type: "finish", finishReason: { unified: "tool-calls", raw: undefined }, usage });
                    controller.close();
                },
            }
        )
    };
}


export async function drain(events: AsyncIterable<unknown>): Promise<void> {
    for await (const _event of events)
        void _event;
}
