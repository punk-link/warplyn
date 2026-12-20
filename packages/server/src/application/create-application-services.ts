import type { ApplicationServices } from "./application-services.js";
import { createEditorialCapabilityStreamer } from "./create-editorial-capability-streamer.js";
import { createActionCapabilityHandlers } from "./create-action-capability-handlers.js";
import { ArticleService } from "./articles/article-service.js";
import { AssistantService } from "./assistant/assistant-service.js";
import type { AvailableModelsProvider } from "./settings/available-models-provider.js";
import type { BackupSnapshotCreator } from "./settings/backup-snapshot-creator.js";
import type { AssistantArtifactStore } from "./assistant/assistant-artifact-store.js";
import type { AssistantStore } from "./assistant/assistant-store.js";
import type { ApplicationModelResolver } from "./application-model-resolver.js";
import { PublishingService } from "./publishing/publishing-service.js";
import { StyleCorpusService } from "./editorial/style/style-corpus-service.js";
import { ApplicationSettingsService } from "./settings/application-settings-service.js";
import { ProposalSummaryService } from "./editorial/proposals/proposal-summary-service.js";
import { FactCheckService } from "./editorial/fact-checking/fact-check-service.js";
import type { FactCheckRunStore } from "./editorial/fact-checking/fact-check-run-store.js";
import type { ArticleStore } from "./articles/article-store.js";
import type { SettingsStore } from "./settings/settings-store.js";
import type { StyleCorpusStore } from "./capabilities/contracts/style-corpus-store.js";
import type { SystemDateTimeFormatProvider } from "./settings/system-date-time-format-provider.js";
import type { CredentialStore } from "./settings/credential-store.js";
import { EditorialCapabilityCatalog } from "./assistant/capabilities/editorial-capability-catalog.js";
import { AssistantCapabilityLoop } from "./assistant/capabilities/assistant-capability-loop.js";
import { AssistantCompletionService } from "./assistant/completion/assistant-completion-service.js";
import { persistFactCheckArtifact } from "./editorial/fact-checking/persist-fact-check-artifact.js";
import { preservesProtectedContent, requiresProposalReview, validateProposalResult } from "./editorial/proposals/proposal-result-policy.js";
import { scopeTypographyReview } from "./editorial/style/typography-review-scope.js";
import { AssistantRequestPreparer } from "./assistant/requests/assistant-request-preparer.js";
import { getConversationHistory } from "./assistant/requests/conversation-history.js";
import type { EditorialService } from "./editorial/editorial-service.js";
import type { TelemetryObserver } from "./telemetry/telemetry-observer.js";
import { CreateApplicationServicesOptions } from "./create-application-services-options.js";
import { AssistantSkillRecoveryService } from "./skills/assistant-skill-recovery-service.js";


export interface ApplicationServiceStores {
    articles: ArticleStore;
    styleCorpus: StyleCorpusStore;
    assistant: AssistantStore;
    artifacts: AssistantArtifactStore;
    engines: ApplicationModelResolver;
    factChecks?: ConstructorParameters<typeof FactCheckService>[0] & FactCheckRunStore;
}


export interface ApplicationSettingsDependencies {
    settings: SettingsStore;
    dateTimeFormat: SystemDateTimeFormatProvider;
    models: AvailableModelsProvider;
    createConnectionId: () => string;
    backups?: BackupSnapshotCreator;
    credentialStore?: CredentialStore;
}


export interface ApplicationServiceIntegration {
    editorial?: EditorialService;
    telemetry?: TelemetryObserver;
}


export function createApplicationServices({
    stores, settings, integration = {}, skills: { catalog: skills, authorSkills: authorSkillService },
}: CreateApplicationServicesOptions): ApplicationServices {
    const factChecks = stores.factChecks ?? { listFactChecks: () => [], resolveFactCheckFinding: () => undefined, saveFactCheckRun: () => undefined };
    const skillRecovery = new AssistantSkillRecoveryService(authorSkillService,
        (requestId) => stores.assistant.getRequest(requestId)?.status === "completed");
    const articleService = new ArticleService(stores.articles, stores.assistant, integration.telemetry,
        () => stores.engines.resolveRevisionDescriptionGenerator?.(), () => stores.engines.resolveArticleTitleGenerator?.(), stores.styleCorpus);
    const publishing = new PublishingService(settings.settings);
    const factCheckService = new FactCheckService(factChecks);
    const styleCorpusService = new StyleCorpusService(stores.styleCorpus, stores.engines, stores.articles, stores.artifacts);
    const capabilities = integration.editorial
        ? new EditorialCapabilityCatalog(articleService, stores.artifacts, publishing,
            createEditorialCapabilityStreamer(integration.editorial), styleCorpusService, factChecks,
            createActionCapabilityHandlers({ articles: articleService, publishing, styleCorpus: styleCorpusService, assistant: stores.assistant }))
        : undefined;
    const preparation = new AssistantRequestPreparer({
        articles: stores.articles, assistant: stores.assistant, styleCorpus: stores.styleCorpus,
        engines: {
            isGenerationConfigured: (operation, skillId) => Boolean(stores.engines.resolve(operation, skillId)),
            resolveAssistant: (operation, skillId) => stores.engines.resolveAssistant?.(operation, skillId),
            resolveAssistantActionIntentVerifier: () => stores.engines.resolveAssistantActionIntentVerifier?.(),
        }, capabilities, skills,
    });
    const capabilityLoop = new AssistantCapabilityLoop({ assistant: stores.assistant, engines: stores.engines, capabilities, authorSkills: authorSkillService, skills, conversationHistory: (articleId, limit) => getConversationHistory(stores.assistant, articleId, limit) });
    const completion = new AssistantCompletionService({
        articles: stores.articles, assistant: stores.assistant, styleCorpus: stores.styleCorpus,
        artifacts: stores.artifacts, factChecks, capabilities,
    }, {
        preservesProtectedContent, requiresProposalReview, validateProposalResult, scopeTypographyReview,
        persistFactCheck: (input) => persistFactCheckArtifact({ ...input, artifacts: stores.artifacts, factChecks }),
    });

    return {
        articles: articleService,
        assistant: new AssistantService({ assistant: stores.assistant, styleCorpus: stores.styleCorpus, factChecks, settings: settings.settings }, articleService, integration.telemetry, preparation, capabilityLoop, completion),
        settings: new ApplicationSettingsService(settings.settings, settings.dateTimeFormat, settings.models,
            settings.createConnectionId, settings.backups, settings.credentialStore, integration.telemetry),
        publishing,
        styleCorpus: styleCorpusService,
        proposalSummaries: new ProposalSummaryService(stores.engines, stores.artifacts),
        factChecks: factCheckService,
        skills,
        skillRecovery,
        ...(authorSkillService ? { authorSkills: authorSkillService } : {}),
        ...(capabilities ? { capabilities } : {}),
    };
}
