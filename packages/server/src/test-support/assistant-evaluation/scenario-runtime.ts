import type { ApplicationServices } from "../../application/application-services.js";
import type { EditorialCapabilityCatalog } from "../../application/assistant/capabilities/editorial-capability-catalog.js";
import type { ApplicationSkillServices } from "../../application/application-skill-services.js";
import type { EvaluationEngine } from "./evaluation-engine.js";


export interface ScenarioRuntime {
    services: ApplicationServices;
    catalog: EditorialCapabilityCatalog;
    skills: ApplicationSkillServices;
    setEngine(engine: EvaluationEngine): void;
    toolExecutionStarted(capability: string): void;
    toolExecutionFinished(capability: string): void;
}
