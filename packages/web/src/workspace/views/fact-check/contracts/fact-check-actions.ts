import { type FactCheckFinding } from "@skladno/shared";


export interface FactCheckActions {
    runAgain: () => void;
    selectRun?: (index: number | undefined) => void;
    resolve: (findingId: string, resolution: NonNullable<FactCheckFinding["resolution"]>) => Promise<void>;
    proposeCorrections: (findings: FactCheckFinding[]) => void;
}
