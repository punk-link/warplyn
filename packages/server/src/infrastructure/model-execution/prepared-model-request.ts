import type { streamText, ModelMessage } from "ai";


export type PreparedModelRequest = Pick<Parameters<typeof streamText>[0],
    "model" | "instructions" | "providerOptions" | "abortSignal"
    | "telemetry" | "onStepStart" | "onStepEnd" | "onAbort" | "onError"> &
    ({ prompt: string | ModelMessage[]; messages?: never } | { messages: ModelMessage[]; prompt?: never });
