import type { EvaluationCheck } from "./evaluation-result.js";


export interface EditorialWritingResult {
    id: string;
    category: "editorial";
    mode: "offline-fixture";
    status: "passed" | "failed";
    sample: number;
    text: string;
    checks: EvaluationCheck[];
    selectedScope: boolean;
    assistantModelCalls: number;
    editorialModelCalls: number;
    modelInputHash: string;
    skillVersion: string;
    skillHash: string;
    latencyMs: number;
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
