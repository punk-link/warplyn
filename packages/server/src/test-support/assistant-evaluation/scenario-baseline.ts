import type { ProtectedStateSnapshot } from "./protected-state-snapshot.js";


export interface ScenarioBaseline {
    articleState: string;
    protectedState: ProtectedStateSnapshot;
    artifacts: number;
}
