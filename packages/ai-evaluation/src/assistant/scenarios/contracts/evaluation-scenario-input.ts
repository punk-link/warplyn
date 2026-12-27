import type { EvaluationContextExpectation } from "./evaluation-context-expectation.js";
import type { EvaluationScenario } from "./evaluation-scenario.js";


export type EvaluationScenarioInput = Omit<EvaluationScenario, "expectedContext"> & { expectedContext?: Partial<EvaluationContextExpectation> };
