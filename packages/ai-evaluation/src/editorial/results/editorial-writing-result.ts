import type { EvaluationCheck } from "../../contracts/evaluation-check.js";
import type { EvaluationStageDiagnostic } from "../../diagnostics/evaluation-diagnostics.js";


export interface EditorialWritingResult {
    scenario: { id: string; category: "editorial"; sample: number };
    execution: {
        mode: "offline-fixture";
        status: "passed" | "failed";
        failureCategory: null;
        failureOrigin: "none";
        latencyMs: number;
        stageDiagnostics: EvaluationStageDiagnostic[];
        attempts: { assistantModelCalls: number; editorialModelCalls: number };
    };
    response: { text: string; checks: EvaluationCheck[]; selectedScope: boolean };
    models: { assistantCalls: number; editorialCalls: number; inputHash: string };
    skill: { version: string; hash: string };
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
