import type { ApplicationServices } from "./application-services.js";
import { createEditorialCapabilityStreamer } from "./create-editorial-capability-streamer.js";
import { createActionCapabilityHandlers } from "./create-action-capability-handlers.js";
import { ArticleService } from "./articles/services/article-service.js";
import { AssistantService } from "./assistant/services/assistant-service.js";
import { PublishingService } from "./publishing/services/publishing-service.js";
import { StyleCorpusService } from "./editorial/style/services/style-corpus-service.js";
import { ApplicationSettingsService } from "./settings/services/application-settings-service.js";
import { ProposalSummaryService } from "./editorial/proposals/services/proposal-summary-service.js";
import { FactCheckService } from "./editorial/fact-checking/services/fact-check-service.js";
import { EditorialCapabilityCatalog } from "./assistant/capabilities/catalog/editorial-capability-catalog.js";
import { AssistantCapabilityLoop } from "./assistant/capabilities/execution/assistant-capability-loop.js";
import { AssistantCompletionService } from "./assistant/completion/services/assistant-completion-service.js";
import { persistFactCheckArtifact } from "./editorial/fact-checking/persist-fact-check-artifact.js";
import { preservesProtectedContent, requiresProposalReview, validateProposalResult } from "./editorial/proposals/proposal-result-policy.js";
import { scopeTypographyReview } from "./editorial/style/typography/typography-review-scope.js";
import { AssistantRequestPreparer } from "./assistant/requests/preparation/assistant-request-preparer.js";
import { getConversationHistory } from "./assistant/requests/conversation-history.js";
import type { CreateApplicationServicesOptions } from "./create-application-services-options.js";
import { AssistantSkillRecoveryService } from "./skills/recovery/services/assistant-skill-recovery-service.js";


export function createApplicationServices(
    options: CreateApplicationServicesOptions
): ApplicationServices {
    const { stores, settings, integration = {}, skills: { catalog: skills, authorSkills: authorSkillService } } = options;
    const factChecks = stores.factChecks ?? { listFactChecks: () => [], resolveFactCheckFinding: () => undefined, saveFactCheckRun: () => undefined };
    const skillRecovery = new AssistantSkillRecoveryService(
        authorSkillService,
        (requestId) => stores.assistant.getRequest(requestId)?.status === "completed"
    );
    const articleService = new ArticleService(
        stores.articles,
        stores.assistant,
        integration.telemetry,
        () => stores.engines.resolveRevisionDescriptionGenerator?.(),
        () => stores.engines.resolveArticleTitleGenerator?.(),
        stores.styleCorpus
    );
    const publishing = new PublishingService(settings.settings);
    const factCheckService = new FactCheckService(factChecks);
    const styleCorpusService = new StyleCorpusService(stores.styleCorpus, stores.engines, stores.articles, stores.artifacts);
    const capabilities = createCapabilities(options, articleService, publishing, styleCorpusService, factChecks);
    const assistant = createAssistant(options, articleService, capabilities, factChecks);
    const applicationSettings = createSettings(options);

    return {
        articles: articleService,
        assistant,
        settings: applicationSettings,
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


function createCapabilities(
    { stores, integration = {} }: CreateApplicationServicesOptions,
    articleService: ArticleService,
    publishing: PublishingService,
    styleCorpusService: StyleCorpusService,
    factChecks: ConstructorParameters<typeof FactCheckService>[0],
) {
    if (!integration.editorial)
        return undefined;

    return new EditorialCapabilityCatalog(
        articleService,
        stores.artifacts,
        publishing,
        createEditorialCapabilityStreamer(integration.editorial),
        styleCorpusService,
        factChecks,
        createActionCapabilityHandlers({ articles: articleService, publishing, styleCorpus: styleCorpusService, assistant: stores.assistant })
    );
}


function createAssistant(
    { stores, settings, integration = {}, skills: { catalog: skills, authorSkills: authorSkillService } }: CreateApplicationServicesOptions,
    articleService: ArticleService,
    capabilities: EditorialCapabilityCatalog | undefined,
    factChecks: NonNullable<CreateApplicationServicesOptions["stores"]["factChecks"]>,
) {
    const preparation = new AssistantRequestPreparer(
        {
            articles: stores.articles,
            assistant: stores.assistant,
            styleCorpus: stores.styleCorpus,
            engines: {
                isGenerationConfigured: (operation, skillId) => Boolean(stores.engines.resolve(operation, skillId)),
                resolveAssistant: (operation, skillId) => stores.engines.resolveAssistant?.(operation, skillId),
                resolveAssistantActionIntentVerifier: () => stores.engines.resolveAssistantActionIntentVerifier?.(),
            },
            capabilities,
            skills,
        }
    );
    const capabilityLoop = new AssistantCapabilityLoop({ assistant: stores.assistant, engines: stores.engines, capabilities, authorSkills: authorSkillService, skills, conversationHistory: (articleId, limit) => getConversationHistory(stores.assistant, articleId, limit) });
    const completion = new AssistantCompletionService(
        {
            articles: stores.articles,
            assistant: stores.assistant,
            styleCorpus: stores.styleCorpus,
            artifacts: stores.artifacts,
            factChecks,
            capabilities,
        },
        {
            preservesProtectedContent,
            requiresProposalReview,
            validateProposalResult,
            scopeTypographyReview,
            persistFactCheck: (input) => persistFactCheckArtifact({ ...input, artifacts: stores.artifacts, factChecks }),
        }
    );

    return new AssistantService({ assistant: stores.assistant, styleCorpus: stores.styleCorpus, factChecks, settings: settings.settings }, articleService, integration.telemetry, preparation, capabilityLoop, completion);
}


function createSettings({ settings, integration = {} }: CreateApplicationServicesOptions) {
    return new ApplicationSettingsService(
        settings.settings,
        settings.dateTimeFormat,
        settings.models,
        settings.createConnectionId,
        settings.backups,
        settings.credentialStore,
        integration.telemetry
    );
}
