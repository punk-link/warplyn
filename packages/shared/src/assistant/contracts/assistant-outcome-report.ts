export const assistantOutcomeReportPath = "/api/assistant/outcomes";


export interface AssistantRunMetrics {
    outcome: AssistantRunOutcome;
    artifact: AssistantCompletedArtifact;
    durationMs: number;
    stepCount: number;
    stepDurationMs: number;
    discoveryMisses: number;
}


export type AssistantRunOutcome = "completed" | "cancelled" | "step_exhaustion" | "validation_failure" | "completion_failure" | "failed";
export type AssistantCompletedArtifact = "none" | "proposal" | "translation" | "findings" | "partial_findings" | "alternatives" | "edit";


export interface AssistantOutcomeReport {
    retention: { kind: "memory"; maxRuns: number; maxStepsPerRun: number; maxDurationMs: number };
    runs: { count: number; durationMs: number; outcomes: Record<AssistantRunOutcome, number> };
    steps: { count: number; durationMs: number };
    discoveryMisses: number;
    artifacts: Record<AssistantCompletedArtifact, number>;
}


export interface AssistantOutcomeClient {
    getAssistantOutcomeReport(): Promise<AssistantOutcomeReport>;
    clearAssistantOutcomeReport(): Promise<void>;
}
