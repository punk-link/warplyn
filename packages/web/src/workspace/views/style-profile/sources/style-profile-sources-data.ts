import type { ArticleRevision, GeneralSettings, StyleCorpus } from "@skladno/shared";


export interface StyleProfileSourcesData {
    corpus: StyleCorpus | undefined;
    revisions: readonly { revision: Omit<ArticleRevision, "content">; number: number }[];
    generalSettings: GeneralSettings;
    pendingAction: string | undefined;
    adding: boolean;
    name: string;
    content: string;
    validationFailed: boolean;
    uploadFailed: boolean;
}

