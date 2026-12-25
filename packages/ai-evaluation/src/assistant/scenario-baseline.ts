import { type ProtectedStateSnapshot } from "@skladno/server/testing/state";


export interface ScenarioBaseline {
    articleState: string;
    protectedState: ProtectedStateSnapshot;
    artifacts: number;
}
