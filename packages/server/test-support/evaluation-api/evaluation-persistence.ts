import type { TestPersistence } from "../test-persistence.js";


export interface EvaluationPersistence {
    assistant: Pick<TestPersistence["assistant"], "completeRequest" | "createRequest" | "getRequest" | "listMessages">;
    editorialArtifacts: Pick<TestPersistence["editorialArtifacts"], "createEditorialArtifact" | "createEditorialArtifactWithCitations"
        | "listEditorialArtifacts" | "listSourceCitations" | "updateEditorialArtifactContent">;
    settings: Pick<TestPersistence["settings"], "saveSetting">;
}
