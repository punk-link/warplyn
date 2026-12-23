import type { EvaluationCheck } from "./evaluation-result.js";
import type { EvaluationStageDiagnostic } from "./evaluation-diagnostics.js";


export interface EditorialWritingResult {
    id: string;
    category: "editorial";
    mode: "offline-fixture";
    status: "passed" | "failed";
    sample: number;
    failureCategory: null;
    failureOrigin: "none";
    text: string;
    checks: EvaluationCheck[];
    selectedScope: boolean;
    assistantModelCalls: number;
    editorialModelCalls: number;
    modelInputHash: string;
    skillVersion: string;
    skillHash: string;
    latencyMs: number;
    stageDiagnostics: EvaluationStageDiagnostic[];
    attempts: { assistantModelCalls: number; editorialModelCalls: number };
    usage: {
        providerCalls: number;
        inputTokens: null;
        outputTokens: null;
        costDollars: number;
    };
    humanReview: {
        rubricVersion: string;
        meaning: "not-reviewed";
        voice: "not-reviewed";
    };
}
