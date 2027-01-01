import { streamText, type TextStreamPart, type ToolSet } from "ai";
import { defaultModelExecutionPolicy, type ModelExecutionPolicy } from "@skladno/shared";
import type { PreparedModelRequest } from "./prepared-model-request.js";
import type { ModelStreamExecutor } from "../../../application/model-execution/ports/model-stream-executor.js";
import type { ModelStreamEvent } from "../../../application/model-execution/events/model-stream-event.js";
import { createAiSdkTimeout } from "../providers/ai-sdk-provider.js";
import { waitForModelRetry } from "../recovery/model-call-recovery.js";
import type { ModelCallRecoveryRuntime } from "../recovery/model-call-recovery-runtime.js";
import { composeModelSystemRules } from "../../instructions/compose-model-system-rules.js";


/** Compatibility adapter: prepared SDK requests stay inside infrastructure. */
export class AiSdkModelStreamExecutor implements ModelStreamExecutor {
    constructor(
        private readonly options: PreparedModelRequest,
        private readonly continuation: (metadata: unknown) => string | undefined,
        private readonly recovery: { replaySafe: boolean; policy?: ModelExecutionPolicy; runtime?: ModelCallRecoveryRuntime }
    ) { }


    async *stream(signal: AbortSignal): AsyncIterable<ModelStreamEvent> {
        let attempt = 0;
        while (!signal.aborted) {
            attempt += 1;
            const policy = this.recovery.policy ?? defaultModelExecutionPolicy;
            const result = streamText(
                {
                    ...this.options,
                    instructions: composeModelSystemRules(this.options.instructions),
                    maxRetries: 0,
                    timeout: this.options.timeout ?? createAiSdkTimeout(policy),
                    abortSignal: signal
                }
            );
            const failure = yield* this.streamAttempt(result, signal);
            if (!failure)
                return;

            const decision = await this.getRetryDecision(failure.error, attempt, signal);
            if (decision === "retry")
                continue;

            if (decision === "aborted") {
                yield { type: "aborted" };
                return;
            }

            yield { type: "failed", error: failure.error };

            return;
        }

        yield { type: "aborted" };
    }


    private async *streamAttempt(result: ReturnType<typeof streamText>, signal: AbortSignal): AsyncGenerator<ModelStreamEvent,
        { error: unknown } | undefined> {
        const state: StreamAttemptState = { hasOutput: false };
        try {
            for await (const part of result.stream) {
                const outcome = readStreamPart(part, state);
                if (outcome.type === "text")
                    yield { type: "text", text: outcome.text };
                else if (outcome.type === "failure")
                    return yield* this.handleFailure(outcome.error, state);
                else if (outcome.type === "abort")
                    return yield* this.handleAbort(outcome.reason, signal, state);
            }
        } catch (error) {
            return yield* this.handleFailure(error, state);
        }

        return yield* this.finishAttempt(result, state);
    }


    private async *handleFailure(error: unknown, state: StreamAttemptState): AsyncGenerator<ModelStreamEvent,
        { error: unknown } | undefined> {
        if (!state.hasOutput)
            return { error };

        yield { type: "failed", error };
    }


    private async *handleAbort(reason: string | undefined, signal: AbortSignal, state: StreamAttemptState): AsyncGenerator<ModelStreamEvent,
        { error: unknown } | undefined> {
        if (!signal.aborted && !state.hasOutput && isFirstChunkTimeout(reason))
            return { error: createStreamTimeoutError(reason) };

        yield { type: "aborted" };
    }


    private async *finishAttempt(result: ReturnType<typeof streamText>, state: StreamAttemptState): AsyncGenerator<ModelStreamEvent,
        { error: unknown } | undefined> {
        if (state.finishReason === undefined)
            return;

        try {
            const finalStep = await result.finalStep;
            const usage = await result.totalUsage;
            yield {
                type: "finished",
                finishReason: state.finishReason,
                continuation: this.continuation(finalStep.providerMetadata),
                usage: {
                    inputTokens: usage.inputTokens,
                    outputTokens: usage.outputTokens,
                    totalTokens: usage.totalTokens,
                }
            };
        } catch (error) {
            yield { type: "failed", error };
        }
    }


    private async getRetryDecision(error: unknown, attempt: number, signal: AbortSignal): Promise<"retry" | "stop" | "aborted"> {
        try {
            const retry = await waitForModelRetry(
                error,
                attempt,
                {
                    signal,
                    replaySafe: this.recovery.replaySafe,
                    policy: this.recovery.policy,
                    ...(this.recovery.runtime ? { runtime: this.recovery.runtime } : {})
                }
            );
            if (retry)
                return "retry";

            if (signal.aborted)
                return "aborted";

            return "stop";
        } catch {
            return signal.aborted ? "aborted" : "stop";
        }
    }
}


interface StreamAttemptState {
    hasOutput: boolean;
    finishReason?: string;
}


type StreamPart = TextStreamPart<ToolSet>;


type StreamPartOutcome =
    | { type: "text"; text: string }
    | { type: "failure"; error: unknown }
    | { type: "abort"; reason?: string }
    | { type: "continue" };


function readStreamPart(part: StreamPart, state: StreamAttemptState): StreamPartOutcome {
    if (part.type === "error")
        return { type: "failure", error: part.error };

    if (part.type === "abort")
        return { type: "abort", reason: part.reason };

    if (part.type === "finish") {
        state.finishReason = part.finishReason;
        return { type: "continue" };
    }

    if (hasModelOutput(part.type))
        state.hasOutput = true;

    if (part.type === "text-delta")
        return { type: "text", text: part.text };

    return { type: "continue" };
}


function hasModelOutput(type: string): boolean {
    switch (type) {
        case "start":
        case "start-step":
            return false;
        default:
            return true;
    }
}


function isFirstChunkTimeout(reason: string | undefined): boolean {
    const firstChunkTimeoutPattern = /first chunk timeout\b/i;
    return Boolean(reason && firstChunkTimeoutPattern.test(reason));
}


function createStreamTimeoutError(reason: string | undefined): Error {
    const error = new Error(reason ?? "First chunk timeout exceeded.");
    error.name = "TimeoutError";
    return error;
}
