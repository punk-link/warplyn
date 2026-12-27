import type { ArticleService } from "./articles/services/article-service.js";
import type { AssistantService } from "./assistant/services/assistant-service.js";
import type { ApplicationSettingsService } from "./settings/services/application-settings-service.js";
import type { PublishingService } from "./publishing/services/publishing-service.js";
import type { StyleCorpusService } from "./editorial/style/services/style-corpus-service.js";
import type { ProposalSummaryService } from "./editorial/proposals/services/proposal-summary-service.js";
import type { FactCheckService } from "./editorial/fact-checking/services/fact-check-service.js";
import type { EditorialCapabilityCatalog } from "./assistant/capabilities/catalog/editorial-capability-catalog.js";
import type { AssistantSkillCatalog } from "./skills/catalog/assistant-skill-catalog.js";
import type { AuthorSkillService } from "./skills/authoring/services/author-skill-service.js";
import type { AssistantSkillRecoveryService } from "./skills/recovery/services/assistant-skill-recovery-service.js";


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
