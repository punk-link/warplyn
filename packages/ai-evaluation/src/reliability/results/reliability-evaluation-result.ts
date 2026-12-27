export interface ReliabilityEvaluationResult {
    id: "replay-safe-transient" | "non-replay-safe-transient" | "retry-budget-exhausted";
    sample: number;
    category: "simulated-reliability";
    mode: "offline-reliability";
    status: "passed" | "failed";
    outcome: "completed" | "failed";
    failureCategory: "network" | "provider" | "invalid_output" | "incomplete_stream" | "session_expired" | "unknown" | "cancelled" | null;
    failureOrigin: "simulated";
    attempts: { providerAttempts: number; recoveryRetries: number };
    stageLatencyMs: { kind: "simulated"; providerAttempts: number[]; retryBackoff: number[]; total: number };
    checks: { dimension: "recovery" | "usage"; name: string; pass: boolean }[];
    usage: { providerCalls: 0; inputTokens: null; outputTokens: null; costDollars: 0 };
}
