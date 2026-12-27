import { type ArticleRevisionSummary, type FactCheck, type GeneralSettings } from "@skladno/shared";


export interface FactCheckData {
    factCheck: FactCheck | undefined;
    currentRevisionId?: string;
    revisions?: (ArticleRevisionSummary | import("@skladno/shared").ArticleRevision)[];
    runs?: FactCheck[];
    selectedRun?: number;
    revisionNumber?: number;
    reusedRevisionNumbers?: Record<string, number>;
    stale: boolean;
    historical?: boolean;
    generalSettings?: GeneralSettings;
    checkingClaimCount?: number;
}
