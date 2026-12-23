export interface EvaluationToolCall {
    capability: string;
    input: Readonly<Record<string, string>>;
    status: "completed" | "failed";
    execution?: "read" | "action" | "artifact";
}
