import type { EvaluationPersistence } from "./evaluation-persistence.js";
import type { TestPersistence } from "../test-persistence.js";


const stores = new WeakMap<EvaluationPersistence, TestPersistence>();


export function registerEvaluationStores(persistence: TestPersistence): EvaluationPersistence {
    const ports: EvaluationPersistence = {
        assistant: persistence.assistant,
        editorialArtifacts: persistence.editorialArtifacts,
        settings: persistence.settings,
    };
    stores.set(ports, persistence);
    return ports;
}


export function getEvaluationStores(persistence: EvaluationPersistence): TestPersistence {
    const value = stores.get(persistence);
    if (!value)
        throw new Error("Unknown evaluation persistence fixture.");

    return value;
}
