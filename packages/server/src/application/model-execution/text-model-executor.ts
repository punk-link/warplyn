export interface TextModelExecutor {
    generate(request: { prompt: string; system?: string; signal: AbortSignal }): Promise<{
        text: string;
        sources: unknown;
        finishReason: string;
        usage: { inputTokens?: number; outputTokens?: number; totalTokens?: number };
    }>;
}
