export type ModelStreamEvent =
    | { type: "text"; text: string }
    | { type: "finished"; finishReason: string; continuation?: string;
        usage: { inputTokens?: number; outputTokens?: number; totalTokens?: number } }
    | { type: "aborted" }
    | { type: "failed"; error: unknown };
