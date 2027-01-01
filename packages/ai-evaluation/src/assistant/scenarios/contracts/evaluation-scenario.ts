import type { EvaluationContextExpectation } from "./evaluation-context-expectation.js";


export interface EvaluationScenario {
    id: string;
    category: "selection" | "recovery" | "scope" | "formatting" | "workflow";
    message: string;
    material?: { article: string };
    selection?: boolean;
    skill?: string;
    failure?: "transient-read" | "permanent-read" | "artifact" | "malformed" | "cancelled" | "stale";
    locale?: string;
    history?: boolean;
    required: readonly string[];
    forbidden?: readonly string[];
    arguments?: Readonly<Record<string, Readonly<Record<string, string>>>>;
    expectedDiscovery?: {
        operationIds?: readonly string[];
        handoffs?: readonly { operationId: string; destination: string }[];
        excludedOperations?: readonly string[];
    };
    expectedContext: EvaluationContextExpectation;
    expectedFixtureSteps?: number;
    offlineOnly?: boolean;
    outcome: "chat" | "artifact" | "failed";
    pattern?: string;
}
