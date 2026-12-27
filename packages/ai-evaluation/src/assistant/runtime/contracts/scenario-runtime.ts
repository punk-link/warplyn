import type { EvaluationApplication } from "@skladno/server/testing/application";
import type { EvaluationEngine } from "../evaluation-engine.js";


export interface ScenarioRuntime extends EvaluationApplication {
    setEngine(engine: EvaluationEngine): void;
    toolExecutionStarted(capability: string): void;
    toolExecutionFinished(capability: string): void;
}
