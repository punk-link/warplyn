export interface EvaluationResult {
    id: string;
    mode: "fixture-capabilities" | "live-workflow" | "offline";
    status: "completed" | "failed" | "skipped";
    text: string;
    artifacts?: { kind: string; content: string }[];
    generation?: { source: string; selection: boolean };
    requestStatus?: string;
    calls: { capability: string; input: Readonly<Record<string, string>>; status: "completed" | "failed" }[];
    discovered: string[];
    readAttempts: number;
    generations: number;
    state: { unchanged: boolean; artifacts: number; persistedReply: boolean };
    checks: { name: string; pass: boolean }[];
}
