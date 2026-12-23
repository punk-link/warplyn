import type { EditorialEngineRequest } from "../../application/editorial/engine/editorial-engine-request.js";


export interface EditorialWritingScenario {
    id: string;
    request: EditorialEngineRequest;
    selection: boolean;
    selectedSource: string;
    excludedContext: readonly string[];
    requiredSourceAnchors: readonly string[];
    numberedSourceFacts?: readonly {
        number: string;
        anchor: string;
        numberPosition: "before-anchor" | "after-anchor";
    }[];
    fixtureOutput: string;
}
