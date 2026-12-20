export * from "./style/typography.js";
export * from "./style/typography-configuration.js";
export * from "./style/typography-configuration-validation.js";
export * from "./style/typography-presets.js";
export * from "./style/resolve-typography.js";
export { normalizeWritingLanguage, normalizeArticleLanguage } from "./cross-cutting/writing-language.js";
export { styleCorpusTypographyConfigurationPath, createArticleTypographyPath } from "./style/style.js";
export * from "./style/typography-validation.js";
export * from "./text/unicode-characters.js";

export {
    healthPath,
    isHealthResponse,
    parseHealthResponse,
    type ApplicationClient,
    type HealthResponse,
} from "./application/health.js";
export type { EditorialWorkspaceClient } from "./application/client.js";
export {
    articleFilesChannel, articleMarkdownByteLimit, decodeArticleMarkdown, encodeArticleMarkdown,
    getArticleMarkdownFileName, getImportedArticleTitle, isArticleFilesRequest, isArticleMarkdownFile,
    validateArticleMarkdownName, validateArticleMarkdownSize,
    type ArticleFilesClient, type ArticleFilesRequest, type ArticleFilesResult,
    type ArticleMarkdownFile, type ArticleMarkdownSaveResult,
    getArticleFileFormat, getArticleFileName, articleFileExtensions, articleFileMimeTypes,
    isArticleFileFormat, isArticleFileBytes, isArticleFileBytesArray, isArticleSaveTarget,
    type ArticleFileFormat, type ArticleFileBytes, type ArticleSaveTarget,
} from "./articles/files/article-files.js";
export {
    ELECTRON_APPLICATION_METHOD,
    ELECTRON_IPC_CHANNEL,
    isElectronApplicationMethod,
    type ElectronApplicationMethod,
    type ElectronApplicationBridge,
    type ElectronApplicationArguments,
    type ElectronApplicationResult,
    type ElectronCancelRequest,
    type ElectronIpcError,
    type ElectronInvokeRequest,
    type ElectronInvokeResult,
    type ElectronStreamEvent,
    type ElectronStreamRequest,
} from "./application/desktop/electron-ipc.js";
export {
    ELECTRON_LIFECYCLE_CHANNEL,
    ELECTRON_LIFECYCLE_EVENT,
    type ElectronCheckpointResult,
    type ElectronPrepareCloseRequest,
} from "./application/desktop/electron-lifecycle.js";
export { getElectronMessagesFor, type ElectronMessages } from "./application/desktop/electron-messages.js";
export { desktopShellCommands, isDesktopShellCommand, type DesktopShellClient, type DesktopShellCommand } from "./application/desktop/desktop-shell.js";
export { isDesktopUpdateState, type DesktopUpdateClient, type DesktopUpdateState } from "./application/desktop/desktop-updates.js";
export { HTTP_METHOD, HTTP_STATUS } from "./transport/http.js";
export {
    beginTelemetryCapture,
    beginTimedTelemetryCapture,
    isTelemetryEvent,
    isTelemetryFailureCategory,
    telemetrySchemaVersion,
    type DesktopTelemetryClient,
    type TelemetryCapture,
    type TelemetryCaptureSource,
    type TelemetryConsent,
    type TelemetryEvent,
    type TelemetryFailureCategory,
    type TelemetryOperation,
    type TelemetryAiStage,
    type TelemetryAiFailure,
    type TelemetryTermination,
    type TimedTelemetryCapture,
} from "./telemetry/telemetry.js";
export {
    applicationSettingsPath,
    aiConnectionsPath,
    aiModelsPath,
    aiModelPreferencesPath,
    aiAppModelPath,
    aiModelExecutionPolicyPath,
    AI_PROVIDER,
    backupsPath,
    backupExportsPath,
    backupImportsPath,
    restoreBackupPath,
    type BackupBundleManifest,
    keyBindingsPath,
    defaultGeneralSettings,
    defaultInterfaceLocale,
    INTERFACE_LOCALE,
    isAssistantSendMode,
    isAiProvider,
    getAiModelPreferenceId,
    parseAiModelPreferenceId,
    isDateFormatPreference,
    isThemePreference,
    isTimeFormatPreference,
    isTimeZonePreference,
    resolveTheme,
    type ApplicationScreen,
    type ApplicationSettingsClient,
    type ApplicationSettingsSnapshot,
    type AssistantSendMode,
    type BackupPolicy,
    type DateFormatPreference,
    type DirectorySelectionClient,
    type GeneralSettings,
    type InterfaceLocale,
    type ModelPreferences,
    type ReasoningEffort,
    type AiConnection,
    type AppModelPreference,
    type AvailableAiModel,
    type AiProvider,
    type CredentialSource,
    type DesktopSettingsClient,
    type DesktopSettingsLocations,
    type ResolvedTheme,
    type SystemDateTimeFormat,
    type ThemePreference,
    type TimeFormatPreference,
    type TimeZonePreference,
} from "./settings/settings.js";
export {
    defaultModelExecutionPolicy,
    defaultModelExecutionPolicySettings,
    modelExecutionPolicyLimits,
    normalizeModelExecutionPolicySettings,
    resolveModelExecutionPolicy,
    type ModelExecutionPolicy,
    type ModelExecutionPolicySettings,
} from "./settings/model-execution-policy.js";
export {
    KEY_BINDING_COMMAND,
    findKeyBindingConflict,
    formatKeyBinding,
    isKeyBindingCommandId,
    keyBindingCommands,
    areKeyBindingsEqual,
    normalizeKeyBinding,
    resolveKeyBindings,
    type KeyBinding,
    type KeyBindingCategory,
    type KeyBindingCommand,
    type KeyBindingCommandId,
    type KeyBindingOverrides,
    type KeyBindingScope,
} from "./cross-cutting/key-bindings.js";
export { APPLICATION_ERROR, APPLICATION_ERROR_BY_AREA, ApplicationClientError, type ApplicationErrorCode, type ApplicationErrorPayload } from "./cross-cutting/errors.js";
export {
    EDITORIAL_OPERATION,
    EDITORIAL_ERROR_CATEGORY,
    FACT_CHECK_STATUS,
    createEditorialPath,
    createFactCheckResolutionPath,
    createFactChecksPath,
    type EditorialClient,
    type EditorialCompletedEvent,
    type EditorialErrorEvent,
    type EditorialEvent,
    type EditorialOperation,
    type EditorialSession,
    type StyleFinding,
    type StyleReview,
    type EditorialTextDeltaEvent,
    type EditorialToolStatusEvent,
    type FactCheck,
    type FactCheckFinding,
    type FactCheckSource,
    type FactCheckClient,
    type StartEditorialRequest,
    type TranslationMetadata,
} from "./editorial/editorial.js";
export {
    styleCorpusPath,
    styleCorpusRulesPath,
    styleCorpusTypographyPath,
    styleCorpusRebuildPath,
    createArticleStyleRulesPath,
    createArticleTypographyReviewPath,
    createArticleStyleCorpusSnapshotPath,
    type CreateStyleCorpusItemInput,
    type StyleCorpus,
    type StyleCorpusClient,
    type StyleCorpusItem,
    type StyleProfile,
    type StyleProfileRules,
    type StyleTrait,
    type ArticleStyleRulesClient,
    type ArticleStyleCorpusSnapshotClient,
} from "./style/style.js";
export {
    acceptProposalPath,
    applyProposalChanges,
    createTextProposal,
    createProposalSummariesPath,
    createArticleRevisionsPath,
    createArticleDraftPath,
    restoreRevisionPath,
    type AcceptProposalInput,
    type ProposalChange,
    type ProposalChangeSummary,
    type RevisionClient,
    type TextProposal,
    type SummarizeProposalInput,
} from "./articles/revision/revisions.js";
export { findSequenceMatches } from "./cross-cutting/sequence-matches.js";
export { withProposalReplacements, parseProposalReplacements } from "./articles/revision/proposal-replacements.js";
export type { ArticleSummary } from "./articles/article/article-summary.js";
export { summarizeArticle } from "./articles/article/summarize-article.js";
export type { ArticleRevisionSummary } from "./articles/revision/revision.js";
export { articleSummariesPath, createArticlePath } from "./articles/workspace/workspace.js";
export { createRevisionSummariesPath, createRevisionPath } from "./articles/revision/revisions.js";
export type {
    Article,
    CreateArticleInput,
    UpdateArticleInput,
} from "./articles/article/article.js";
export type {
    ArticleDraft,
    SaveArticleDraftInput,
} from "./articles/draft/draft.js";
export type {
    AcceptedChange,
    ArticleRevision,
    RevisionProvenanceKind,
    SaveArticleRevisionInput,
} from "./articles/revision/revision.js";
export { REVISION_PROVENANCE_KIND } from "./articles/revision/revision.js";
export type {
    AppSetting,
    CreateMaterialInput,
    CreateSourceCitationInput,
    CreateEditorialArtifactInput,
    Material,
    SourceCitation,
    UpdateMaterialInput,
    EditorialArtifact,
} from "./persistence/index.js";
export { articlesPath, createArticleArchivePath, createArticlePinPath, pinnedArticleOrderPath, ArticleDraftConflictError, ArticleRevisionConflictError, type ArticleLibraryClient } from "./articles/workspace/workspace.js";
export {
    ASSISTANT_EVENT,
    BUILT_IN_SKILL,
    assistantSkillsPath,
    assistantSkillRecoveryPath,
    createAssistantMessagesPath,
    createAssistantRequestsPath,
    createAssistantClaimSelectionPath,
    createAssistantTranslationRejectionPath,
    createAssistantCheckpointPreviewPath,
    createAssistantCheckpointRestorePath,
    createAssistantEditModePath,
    createAssistantApplyEditPath,
    defaultSkillExecution,
    isSkillExecution,
    type SkillExecution,
    isAssistantEvent,
    editorialOperationSkillMap,
    type AssistantClient,
    type AssistantEditMode,
    type AssistantEditCandidate,
    type AssistantAppliedEdit,
    type AssistantCheckpointComposer,
    type AssistantCheckpointCounts,
    type AssistantCheckpointDraftMode,
    type AssistantCheckpointPreview,
    type RestoreAssistantCheckpointInput,
    type RestoreAssistantCheckpointResult,
    type AssistantAuthorizedAction,
    type AssistantCapabilityActivity,
    type AssistantCapabilityExecution,
    type AssistantEditorialResult,
    type AssistantExecutionMetadata,
    type AssistantEvent,
    type AssistantMessage,
    type AssistantMessageKind,
    type AssistantMessageRole,
    type AssistantMessageStatus,
    type AssistantMessageTemplate,
    type AssistantRequest,
    type AssistantRequestScope,
    type AssistantRequestStatus,
    type AssistantResponseKind,
    type AssistantSkillSource,
    type AssistantSkillReference,
    type AssistantSkillSummary,
    type AssistantStagedCompletion,
    type BuiltInSkillId,
    type FactCheckClaimPreview,
    type NewAssistantRequest,
    type ProposalAcceptance,
    type RetryAssistantRequest,
    type StartAssistantRequest
} from "./assistant/assistant.js";
export { ARTICLE_LANGUAGE, articleLanguages, isArticleLanguage, type ArticleLanguage } from "./cross-cutting/languages.js";
export { desktopSpellingChannel, desktopSpellingLanguageChannel, isSpellingLanguage, isPersonalSpellingWord, isDesktopSpellingRequest, isDesktopSpellingResult, type DesktopSpellingClient, type DesktopSpellingRequest, type DesktopSpellingResult, type DesktopSpellingSnapshot, type DictionaryState } from "./application/desktop/desktop-spelling.js";
export {
    countPublishingCharacters,
    defaultPublishLimitProfileId,
    defaultPublishingSettings,
    getPublishingLength,
    getPublishLimitProfile,
    isPublishLimitProfileId,
    preparePlainTextForPublishing,
    publishLimitProfiles,
    publishSettingsPath,
    PUBLISH_LIMIT_PROFILE,
    type PublishLimitProfile,
    type PublishLimitProfileId,
    type CustomPublishLimitProfile,
    type PublishingLength,
    type PublishingLengthState,
    type PublishingClient,
    type PublishingSettings,
} from "./publishing/publishing.js";

export { hydrateAssistantMessageHistory, type AssistantMessageHistory } from "./assistant/assistant-message-history.js";
export { createAssistantMessageHistoryPath } from "./assistant/assistant.js";

export { success, failure, type Result } from "./cross-cutting/result.js";
export { assistantActivityIds, type AssistantActivityId } from "./assistant/assistant-activity-id.js";
export * from "./articles/notes/editor-notes.js";
export type { AssistantSkillRecoveryStatus } from "./assistant/assistant-skill-recovery.js";
export * from "./articles/article/article-alternatives.js";
