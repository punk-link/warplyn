import type { Article, AssistantRequestScope } from "@skladno/shared";
import type { openEvaluationDatabase, createEvaluationPersistence } from "@skladno/server/testing/persistence";
import type { EvaluationExecution } from "../../../execution/contracts/evaluation-execution.js";
import type { EvaluationScenario } from "../../scenarios/contracts/evaluation-scenario.js";
import type { ScenarioRuntime } from "./scenario-runtime.js";
import type { EvaluationResult } from "../../observation/results/evaluation-result.js";


export interface ScenarioFixture {
    scenario: EvaluationScenario;
    execution: EvaluationExecution;
    storage: {
        directory: string;
        database: ReturnType<typeof openEvaluationDatabase>;
        persistence: ReturnType<typeof createEvaluationPersistence>;
    };
    runtime: ScenarioRuntime;
    result: EvaluationResult;
    signal: AbortSignal;
    cancel(): void;
    request: { article: Article; requestId: string; scope: AssistantRequestScope };
    faults: { duplicateArtifactWritten: boolean; protectedArtifactId?: string; protectedCitationId?: string };
}

