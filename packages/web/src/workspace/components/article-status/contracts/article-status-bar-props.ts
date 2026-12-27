import type { CustomPublishLimitProfile, PublishLimitProfile, PublishLimitProfileId, PublishingLength } from "@skladno/shared";
import type { DraftPresentationState as SaveState } from "../../../drafts/draft-lifecycle.js";
import type { RevisionSelector } from "./revision-selector.js";


export interface ArticleStatusBarProps {
    revisionNumber: number;
    revisionSelector?: RevisionSelector;
    language: string;
    setLanguage: (language: string) => Promise<void>;
    saveState: SaveState;
    length: PublishingLength;
    profile: PublishLimitProfile;
    customProfiles: readonly CustomPublishLimitProfile[];
    setProfile: (id: PublishLimitProfileId) => Promise<void>;
    copyMarkdown: () => Promise<boolean>;
    copyPlainText: () => Promise<boolean>;
}
