import type { EvaluationScenario } from "../../scenarios/contracts/evaluation-scenario.js";
import type { EvaluationCheck } from "../../../contracts/evaluation-check.js";
import type { EvaluationDiscovery } from "../contracts/evaluation-discovery.js";
import type { EvaluationStageDiagnostic } from "../../../diagnostics/contracts/evaluation-stage-diagnostic.js";
import type { EvaluationToolCall } from "../contracts/evaluation-tool-call.js";


type EvaluationResultMode = "offline-fixture" | "offline-integrated" | "live-router" | "live-workflow" | "not-run";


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
