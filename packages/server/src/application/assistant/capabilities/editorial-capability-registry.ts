import { EDITORIAL_CAPABILITY } from "./editorial-capability-id.js";
import { EDITORIAL_CAPABILITY_INPUT } from "./editorial-capability-input.js";
import type { EditorialCapabilityDefinition } from "./editorial-capability-definition.js";
import type { EditorialOperationClassification, EditorialOperationClassificationKind, WorkspaceDestination } from "./editorial-operation-classification.js";
import type { TransportEvaluation } from "./transport-evaluation.js";

const callable = (id: string, kind: Extract<EditorialOperationClassificationKind, "callable-read" | "callable-action" | "callable-artifact">, capability: EditorialCapabilityClassificationId, outcome: string, aliases: readonly string[]): EditorialOperationClassification => ({ id, kind, capability, outcome, aliases });
const handoff = (id: string, destination: WorkspaceDestination, outcome: string, reason: string, aliases: readonly string[]): EditorialOperationClassification => ({ id, kind: "workspace-handoff", destination, outcome, reason, aliases });
const excluded = (id: string, outcome: string, reason: string, aliases: readonly string[]): EditorialOperationClassification => ({ id, kind: "excluded", outcome, reason, aliases });
type EditorialCapabilityClassificationId = EditorialCapabilityDefinition["id"];

/** Author-facing Workspace inventory. It documents authority; it is not a transport API. */
export const editorialOperationClassifications: readonly EditorialOperationClassification[] = [
    callable("article.alternatives", "callable-artifact", EDITORIAL_CAPABILITY.GENERATE_ALTERNATIVES,
        "Generate title, opening, or discussion alternatives for explicit Author review.", ["alternative titles", "opening paragraphs", "discussion prompts"]),
    handoff(
        "typography.manage", "style-profile", "Configure typography rules and rebuild their profile snapshot.",
        "Typography rule editing belongs to the Style Profile View.", ["typography rules", "quotation marks", "spacing conventions"],
    ),
    handoff(
        "typography.check", "style-profile", "Check mechanical typography locally without AI.",
        "Use Check typography in the Style Profile View for the local-only operation.", ["check typography", "local typography"],
    ),
    callable("article.inspect", "callable-read", EDITORIAL_CAPABILITY.INSPECT_ARTICLE, "Inspect current Article metadata and saved Revision.", ["article", "metadata", "current revision"]),
    callable("article.linked.inspect", "callable-read", EDITORIAL_CAPABILITY.INSPECT_LINKED_ARTICLES, "Inspect source and linked translation Articles.", ["linked", "source", "translation article"]),
    callable("article.rename", "callable-action", EDITORIAL_CAPABILITY.RENAME_ARTICLE, "Rename the current Article without a Revision.", ["rename", "title"]),
    callable("article.language.change", "callable-action", EDITORIAL_CAPABILITY.CHANGE_ARTICLE_LANGUAGE, "Change current Article language metadata; this does not translate content.", ["language", "primary language", "metadata"]),
    callable("article.publishing-profile.assign", "callable-action", EDITORIAL_CAPABILITY.ASSIGN_PUBLISHING_PROFILE, "Assign an existing Publishing profile to the current Article.", ["publishing profile", "profile", "guidance"]),
    handoff("article.create", "article-library", "Create a blank Article.", "Article creation needs library choices and selection.", ["create article", "new article"]), handoff("article.delete", "article-library", "Delete the current Article.", "Deletion requires the library confirmation and recovery warning.", ["delete article", "remove article"]), excluded("library.search", "Search the Article library.", "Assistant authority is limited to the current Article.", ["library", "search articles", "all articles"]),
    callable("revisions.inspect", "callable-read", EDITORIAL_CAPABILITY.INSPECT_REVISIONS, "Inspect Revision history.", ["history", "revision", "versions"]), callable("draft.inspect", "callable-read", EDITORIAL_CAPABILITY.INSPECT_DRAFT, "Inspect Draft freshness metadata without Draft text.", ["draft", "checkpoint", "unsaved"]), handoff("draft.mutate", "write", "Edit, discard, or promote a Draft.", "Draft text and conflict recovery remain in the editor.", ["discard draft", "save draft", "promote draft"]), handoff("revision.restore", "revisions", "Restore a Revision.", "Restoring creates a new Revision and requires confirmation.", ["restore revision", "revert"]),
    callable("artifacts.inspect", "callable-read", EDITORIAL_CAPABILITY.INSPECT_ARTIFACTS, "Inspect saved editorial artifact summaries.", ["artifact", "proposal", "editorial work"]), callable("proposal.summary", "callable-read", EDITORIAL_CAPABILITY.INSPECT_PROPOSAL_SUMMARY, "Inspect a saved Proposal summary.", ["summarize proposal", "proposal changes"]), callable("proposal.generate", "callable-artifact", EDITORIAL_CAPABILITY.GENERATE_PROPOSAL, "Prepare a Proposal or one explicitly requested exact edit candidate; direct mode may apply a validated candidate at completion.", ["talking points", "narrative", "flow", "clarity", "rephrase", "rewrite"]), handoff("assistant.reply-apply", "write", "Apply one completed exact edit candidate from its reply.", "The Author clicks Apply on the reply.", ["apply reply", "use suggestion"]), handoff("proposal.decide", "proposal", "Accept, reject, dismiss, or partially accept a Proposal.", "Other Proposal decisions require visual diff review and explicit approval.", ["accept proposal", "reject proposal", "dismiss proposal"]),
    callable("fact-check.run", "callable-artifact", EDITORIAL_CAPABILITY.FACT_CHECK, "Run an advisory Fact Check.", ["fact check", "verify", "citations"]), callable("fact-check.inspect", "callable-read", EDITORIAL_CAPABILITY.INSPECT_FACT_CHECKS, "Inspect current Fact Check findings and freshness.", ["findings", "claims", "fact status"]), callable("fact-check.corrections", "callable-artifact", EDITORIAL_CAPABILITY.GENERATE_FINDING_CORRECTIONS, "Prepare a correction Proposal for explicitly selected Findings.", ["correct findings", "propose corrections"]), handoff("fact-check.resolve", "fact-check", "Resolve a Finding.", "Finding resolution is an Author judgment in Fact Check.", ["resolve finding", "accept evidence"]), excluded("fact-check.claim-selection", "Change a claim's selection in the current Fact Check.", "Only the Author controls the live claim selection.", ["skip claim", "deselect claim", "restore claim"]),
    callable("style-corpus.inspect", "callable-read", EDITORIAL_CAPABILITY.INSPECT_STYLE_CORPUS, "Inspect Style Corpus readiness and compact rules.", ["style corpus", "style profile"]), callable("style-rules.inspect", "callable-read", EDITORIAL_CAPABILITY.INSPECT_ARTICLE_STYLE_RULES, "Inspect current Article-specific style rules.", ["article style rules", "style rules"]), callable("style-rules.set", "callable-action", EDITORIAL_CAPABILITY.SET_ARTICLE_STYLE_RULES, "Replace current Article-specific style rules.", ["set style rules", "replace style rules"]), callable("style-corpus.add-revision", "callable-action", EDITORIAL_CAPABILITY.ADD_REVISION_TO_STYLE_CORPUS, "Add the current immutable Revision to the Style Corpus.", ["add revision to style corpus"]), callable("style-profile.rebuild", "callable-action", EDITORIAL_CAPABILITY.REBUILD_STYLE_PROFILE, "Rebuild the local Style Profile.", ["rebuild style profile"]), callable("style-review.run", "callable-artifact", EDITORIAL_CAPABILITY.STYLE_REVIEW, "Run a Style Review.", ["style review", "voice", "tone"]), handoff("style-corpus.manage", "style-profile", "Manage Style Corpus samples or global rules.", "Corpus management needs the Style Profile View.", ["remove style sample", "global rules", "include sample"]),
    callable("translations.inspect", "callable-read", EDITORIAL_CAPABILITY.INSPECT_TRANSLATIONS, "Inspect prepared translations and Article linkage.", ["prepared translations", "translation status"]), callable("translation.prepare", "callable-artifact", EDITORIAL_CAPABILITY.TRANSLATE, "Prepare a translation Proposal without changing Article language metadata.", ["translate", "translation"]), callable("translation.reject", "callable-action", EDITORIAL_CAPABILITY.REJECT_TRANSLATION, "Reject one prepared translation Proposal without changing Article history.", ["reject translation", "discard translation"]), handoff("translation.create-linked", "translations", "Create or update a linked translation Article.", "Translation Article creation stays explicitly recoverable in Translations.", ["create translation article", "save translation"]), callable("publishing.inspect", "callable-read", EDITORIAL_CAPABILITY.INSPECT_PUBLISHING_GUIDANCE, "Inspect assigned Publishing guidance.", ["publishing guidance", "character limit"]), handoff("publishing.copy", "article-status", "Copy Markdown or plain text for publication.", "Copy remains an explicit local clipboard action.", ["copy markdown", "copy plain text"]), excluded("publishing.profiles.manage", "Create, edit, or delete Publishing profile definitions.", "Publishing profile definitions belong to Settings.", ["edit publishing profile", "new publishing profile"]), excluded("publishing.external", "Publish externally.", "Warplyn never publishes directly.", ["publish", "post externally"]), handoff("workspace.open-view", "write", "Open a Workspace View.", "Workspace navigation remains a renderer-owned action.", ["open view", "go to"]), excluded("application.administration", "Change Settings, credentials, backups, diagnostics, or updates.", "These cross application and privileged boundaries.", ["settings", "credentials", "backup", "diagnostics", "updates"]),
];

export const editorialCapabilityDefinitions: readonly EditorialCapabilityDefinition[] = [
    {
        id: EDITORIAL_CAPABILITY.GENERATE_ALTERNATIVES,
        execution: "artifact",
        allowedContext: "article",
        input: EDITORIAL_CAPABILITY_INPUT.ALTERNATIVE_KIND,
        result: "alternatives",
        retry: "never",
        activity: "editorial",
    },
    {
        id: EDITORIAL_CAPABILITY.INSPECT_ARTICLE,
        execution: "read",
        allowedContext: "article",
        input: EDITORIAL_CAPABILITY_INPUT.NONE,
        result: "article",
        retry: "transient-read",
        activity: "article"
    }, {
        id: EDITORIAL_CAPABILITY.INSPECT_LINKED_ARTICLES,
        execution: "read",
        allowedContext: "article",
        input: EDITORIAL_CAPABILITY_INPUT.NONE,
        result: "linked-articles",
        retry: "transient-read",
        activity: "links"
    }, {
        id: EDITORIAL_CAPABILITY.INSPECT_REVISIONS,
        execution: "read",
        allowedContext: "article",
        input: EDITORIAL_CAPABILITY_INPUT.NONE,
        result: "revisions",
        retry: "transient-read",
        activity: "history"
    }, {
        id: EDITORIAL_CAPABILITY.INSPECT_DRAFT,
        execution: "read",
        allowedContext: "article",
        input: EDITORIAL_CAPABILITY_INPUT.NONE,
        result: "draft",
        retry: "transient-read",
        activity: "draft"
    }, {
        id: EDITORIAL_CAPABILITY.INSPECT_ARTIFACTS,
        execution: "read",
        allowedContext: "article",
        input: EDITORIAL_CAPABILITY_INPUT.NONE,
        result: "artifacts",
        retry: "transient-read",
        activity: "saved"
    }, {
        id: EDITORIAL_CAPABILITY.INSPECT_PROPOSAL_SUMMARY,
        execution: "read",
        allowedContext: "article",
        input: "artifact-id",
        result: "proposal-summary",
        retry: "transient-read",
        activity: "proposal"
    }, {
        id: EDITORIAL_CAPABILITY.INSPECT_FACT_CHECKS,
        execution: "read",
        allowedContext: "article",
        input: EDITORIAL_CAPABILITY_INPUT.NONE,
        result: "fact-checks",
        retry: "transient-read",
        activity: "findings"
    }, {
        id: EDITORIAL_CAPABILITY.INSPECT_PUBLISHING_GUIDANCE,
        execution: "read",
        allowedContext: "article",
        input: EDITORIAL_CAPABILITY_INPUT.NONE,
        result: "publishing-guidance",
        retry: "transient-read",
        activity: "publishing"
    }, {
        id: EDITORIAL_CAPABILITY.INSPECT_STYLE_CORPUS,
        execution: "read",
        allowedContext: "article",
        input: EDITORIAL_CAPABILITY_INPUT.NONE,
        result: "style-corpus",
        retry: "transient-read",
        activity: "corpus"
    }, {
        id: EDITORIAL_CAPABILITY.INSPECT_ARTICLE_STYLE_RULES,
        execution: "read",
        allowedContext: "article",
        input: EDITORIAL_CAPABILITY_INPUT.NONE,
        result: "style-rules",
        retry: "transient-read",
        activity: "rules"
    }, {
        id: EDITORIAL_CAPABILITY.INSPECT_TRANSLATIONS,
        execution: "read",
        allowedContext: "article",
        input: EDITORIAL_CAPABILITY_INPUT.NONE,
        result: "translations",
        retry: "transient-read",
        activity: "translations"
    }, {
        id: EDITORIAL_CAPABILITY.RENAME_ARTICLE,
        execution: "action",
        allowedContext: "article",
        input: EDITORIAL_CAPABILITY_INPUT.TITLE,
        result: "article",
        retry: "never",
        activity: "rename"
    }, {
        id: EDITORIAL_CAPABILITY.CHANGE_ARTICLE_LANGUAGE,
        execution: "action",
        allowedContext: "article",
        input: EDITORIAL_CAPABILITY_INPUT.LANGUAGE,
        result: "article",
        retry: "never",
        activity: "language"
    }, {
        id: EDITORIAL_CAPABILITY.ASSIGN_PUBLISHING_PROFILE,
        execution: "action",
        allowedContext: "article",
        input: EDITORIAL_CAPABILITY_INPUT.PUBLISHING_PROFILE,
        result: "article",
        retry: "never",
        activity: "assignPublishing"
    }, {
        id: EDITORIAL_CAPABILITY.SET_ARTICLE_STYLE_RULES,
        execution: "action",
        allowedContext: "article",
        input: EDITORIAL_CAPABILITY_INPUT.STYLE_RULES,
        result: "style-rules",
        retry: "never",
        activity: "updateRules"
    }, {
        id: EDITORIAL_CAPABILITY.ADD_REVISION_TO_STYLE_CORPUS,
        execution: "action",
        allowedContext: "article",
        input: EDITORIAL_CAPABILITY_INPUT.NONE,
        result: "style-corpus",
        retry: "never",
        activity: "addCorpus"
    }, {
        id: EDITORIAL_CAPABILITY.REBUILD_STYLE_PROFILE,
        execution: "action",
        allowedContext: "article",
        input: EDITORIAL_CAPABILITY_INPUT.NONE,
        prerequisite: "style-corpus",
        result: "style-corpus",
        retry: "never",
        activity: "rebuild"
    }, {
        id: EDITORIAL_CAPABILITY.REJECT_TRANSLATION,
        execution: "action",
        allowedContext: "article",
        input: EDITORIAL_CAPABILITY_INPUT.ARTIFACT_ID,
        result: "translations",
        retry: "never",
        activity: "rejectTranslation"
    }, {
        id: EDITORIAL_CAPABILITY.GENERATE_PROPOSAL,
        execution: "artifact",
        allowedContext: "article",
        selectionCompatible: true,
        input: EDITORIAL_CAPABILITY_INPUT.PROPOSAL_OPERATION,
        result: "proposal",
        retry: "never",
        activity: "prepareProposal"
    }, {
        id: EDITORIAL_CAPABILITY.GENERATE_FINDING_CORRECTIONS,
        execution: "artifact",
        allowedContext: "article",
        input: EDITORIAL_CAPABILITY_INPUT.FINDING_IDS,
        result: "proposal",
        retry: "never",
        activity: "corrections"
    }, {
        id: EDITORIAL_CAPABILITY.FACT_CHECK,
        execution: "artifact",
        allowedContext: "article",
        selectionCompatible: true,
        input: EDITORIAL_CAPABILITY_INPUT.NONE,
        result: "fact-check",
        retry: "never",
        activity: "claims"
    }, {
        id: EDITORIAL_CAPABILITY.STYLE_REVIEW,
        execution: "artifact",
        allowedContext: "article",
        selectionCompatible: true,
        input: EDITORIAL_CAPABILITY_INPUT.NONE,
        prerequisite: "style-corpus",
        result: "style-review",
        retry: "never",
        activity: "style"
    }, {
        id: EDITORIAL_CAPABILITY.TRANSLATE,
        execution: "artifact",
        allowedContext: "article",
        input: EDITORIAL_CAPABILITY_INPUT.TARGET_LANGUAGE,
        prerequisite: "target-language",
        result: "translation",
        retry: "never",
        activity: "translate"
    },
];

export const transportEvaluations: readonly TransportEvaluation[] = [
    {
        transport: "http",
        operation: "style-corpus.manage"
    }, {
        transport: "electron",
        operation: "style-corpus.manage"
    }, {
        transport: "stream",
        operation: "style-review.run"
    }, {
        transport: "stream",
        operation: "proposal.generate"
    }, {
        transport: "stream",
        operation: "fact-check.run"
    }, {
        transport: "stream",
        operation: "translation.prepare"
    }, {
        transport: "http",
        operation: "article.rename"
    }, {
        transport: "http",
        operation: "article.language.change"
    }, {
        transport: "http",
        operation: "article.publishing-profile.assign"
    }, {
        transport: "http",
        operation: "translation.reject"
    }, {
        transport: "http",
        operation: "assistant.reply-apply"
    }, {
        transport: "http",
        operation: "fact-check.claim-selection"
    }, {
        transport: "http",
        operation: "revision.restore"
    }, {
        transport: "electron",
        operation: "article.rename"
    }, {
        transport: "electron",
        operation: "article.language.change"
    }, {
        transport: "electron",
        operation: "article.publishing-profile.assign"
    }, {
        transport: "electron",
        operation: "translation.reject"
    }, {
        transport: "electron",
        operation: "assistant.reply-apply"
    }, {
        transport: "electron",
        operation: "fact-check.claim-selection"
    }, {
        transport: "electron",
        outsideAssistantAuthority: "desktop lifecycle and transport dispatch"
    },
];
