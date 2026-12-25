import type { ArticleService } from "./articles/article-service.js";
import type { AssistantService } from "./assistant/assistant-service.js";
import type { ApplicationSettingsService } from "./settings/application-settings-service.js";
import type { PublishingService } from "./publishing/publishing-service.js";
import type { StyleCorpusService } from "./editorial/style/style-corpus-service.js";
import type { ProposalSummaryService } from "./editorial/proposals/proposal-summary-service.js";
import type { FactCheckService } from "./editorial/fact-checking/fact-check-service.js";
import type { EditorialCapabilityCatalog } from "./assistant/capabilities/catalog/editorial-capability-catalog.js";
import type { AssistantSkillCatalog } from "./skills/catalog/assistant-skill-catalog.js";
import type { AuthorSkillService } from "./skills/authoring/author-skill-service.js";
import type { AssistantSkillRecoveryService } from "./skills/recovery/assistant-skill-recovery-service.js";


export interface ApplicationServices {
    articles: ArticleService;
    assistant: AssistantService;
    settings: ApplicationSettingsService;
    publishing: PublishingService;
    styleCorpus: StyleCorpusService;
    proposalSummaries: ProposalSummaryService;
    factChecks: FactCheckService;
    capabilities?: EditorialCapabilityCatalog;
    skills: AssistantSkillCatalog;
    authorSkills?: AuthorSkillService;
    skillRecovery: AssistantSkillRecoveryService;
}
