import type { ArticleRevisionSummary, GeneralSettings, StyleCorpus, StyleReview } from "@skladno/shared";
import type { StyleProfileSection } from "../../../style-profile-sections.js";


export interface StyleProfileViewData {
    section: StyleProfileSection;
    corpus: StyleCorpus | undefined;
    findings: StyleReview | undefined;
    findingsStale: boolean;
    articleId?: string;
    language?: string;
    revisions?: readonly (ArticleRevisionSummary | import("@skladno/shared").ArticleRevision)[];
    generalSettings?: GeneralSettings;
    typographyStatus?: { busy: boolean; message: string; hasProposal: boolean };
}
