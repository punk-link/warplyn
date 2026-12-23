import type { EvaluationScenario } from "./evaluation-scenarios.js";
import type { EvaluationStageDiagnostic } from "./evaluation-diagnostics.js";


export type EvaluationCheckDimension = "routing" | "context" | "completion" | "response" | "writing";
export type EvaluationResultMode = "offline-fixture" | "offline-integrated" | "live-router" | "live-workflow" | "not-run";


export interface EvaluationCheck {
    dimension: EvaluationCheckDimension;
    name: string;
    pass: boolean;
}


export interface EvaluationToolCall {
    capability: string;
    input: Readonly<Record<string, string>>;
    status: "completed" | "failed";
    execution?: "read" | "action" | "artifact";
}


export interface EvaluationDiscovery {
    operationId: string;
    classification: string;
    capability?: string;
    destination?: string;
}


export interface EvaluationResult {
    id: string;
    category: EvaluationScenario["category"];
    mode: EvaluationResultMode;
    status: "completed" | "failed" | "skipped";
    text: string;
    artifacts: { kind: string; content: string }[];
    routing: {
        calls: EvaluationToolCall[];
        discoveries: EvaluationDiscovery[];
        modelSteps?: number;
        artifactModelStep?: number;
        artifactCallIndex?: number;
        instructionHashes: { stage: "assistant" | "editorial"; hash: string }[];
    };
    context: {
        initialArticleTextIncluded: boolean;
        articleReadAttempts: number;
        selectionReads: number;
        selectionPayload?: { selectedSource: string; readOnlyContext: string };
        generation?: { source: string; selection: boolean };
    };
    completion: {
        requestStatus?: string;
        generationAttempts: number;
        state: {
            articleRevisionPreserved: boolean;
            articleStatePreserved: boolean;
            protectedStatePreserved: boolean;
            artifacts: number;
            completedReplies: number;
            persistedReply: boolean;
        };
    };
    stageDiagnostics: EvaluationStageDiagnostic[];
    failureCategory: EvaluationStageDiagnostic["failure"] | null;
    failureOrigin: "none" | "simulated" | "provider" | "unknown";
    attempts: { assistantModelSteps: number | null; generationAttempts: number; instrumentedModelStages: number };
    editorialQuality: "not-evaluated" | "awaiting-author";
    checks: EvaluationCheck[];
}
