import type { z } from "zod";


export interface StructuredModelExecutor {
    generate<T>(
        request: {
            prompt: string;
            system?: string;
            schema: z.ZodType<T>;
            signal: AbortSignal;
        }
    ): Promise<{ output: T | undefined; finishReason: string; usage: { inputTokens?: number; outputTokens?: number; totalTokens?: number } }>;
}
