export interface EvaluationScenario {
    id: string;
    category: "selection" | "recovery" | "scope" | "formatting" | "workflow";
    message: string;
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
    expectedContext: {
        initialArticleTextIncluded: boolean;
        articleReadAttempts: number;
        selectionReads: number;
        selectionSource?: string;
        selectionReadOnlyContext?: string;
        generation?: { source: string; selection: boolean };
    };
    expectedFixtureSteps?: number;
    offlineOnly?: boolean;
    outcome: "chat" | "artifact" | "failed";
    pattern?: string;
}
