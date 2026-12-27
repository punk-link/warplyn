import { EDITORIAL_CAPABILITY } from "./editorial-capability-id.js";
import { EDITORIAL_CAPABILITY_INPUT } from "./editorial-capability-input.js";
import type { EditorialCapabilityDefinition } from "./editorial-capability-definition.js";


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
    },
    {
        id: EDITORIAL_CAPABILITY.INSPECT_LINKED_ARTICLES,
        execution: "read",
        allowedContext: "article",
        input: EDITORIAL_CAPABILITY_INPUT.NONE,
        result: "linked-articles",
        retry: "transient-read",
        activity: "links"
    },
    {
        id: EDITORIAL_CAPABILITY.INSPECT_REVISIONS,
        execution: "read",
        allowedContext: "article",
        input: EDITORIAL_CAPABILITY_INPUT.NONE,
        result: "revisions",
        retry: "transient-read",
        activity: "history"
    },
    {
        id: EDITORIAL_CAPABILITY.INSPECT_DRAFT,
        execution: "read",
        allowedContext: "article",
        input: EDITORIAL_CAPABILITY_INPUT.NONE,
        result: "draft",
        retry: "transient-read",
        activity: "draft"
    },
    {
        id: EDITORIAL_CAPABILITY.INSPECT_ARTIFACTS,
        execution: "read",
        allowedContext: "article",
        input: EDITORIAL_CAPABILITY_INPUT.NONE,
        result: "artifacts",
        retry: "transient-read",
        activity: "saved"
    },
    {
        id: EDITORIAL_CAPABILITY.INSPECT_PROPOSAL_SUMMARY,
        execution: "read",
        allowedContext: "article",
        input: "artifact-id",
        result: "proposal-summary",
        retry: "transient-read",
        activity: "proposal"
    },
    {
        id: EDITORIAL_CAPABILITY.INSPECT_FACT_CHECKS,
        execution: "read",
        allowedContext: "article",
        input: EDITORIAL_CAPABILITY_INPUT.NONE,
        result: "fact-checks",
        retry: "transient-read",
        activity: "findings"
    },
    {
        id: EDITORIAL_CAPABILITY.INSPECT_PUBLISHING_GUIDANCE,
        execution: "read",
        allowedContext: "article",
        input: EDITORIAL_CAPABILITY_INPUT.NONE,
        result: "publishing-guidance",
        retry: "transient-read",
        activity: "publishing"
    },
    {
        id: EDITORIAL_CAPABILITY.INSPECT_STYLE_CORPUS,
        execution: "read",
        allowedContext: "article",
        input: EDITORIAL_CAPABILITY_INPUT.NONE,
        result: "style-corpus",
        retry: "transient-read",
        activity: "corpus"
    },
    {
        id: EDITORIAL_CAPABILITY.INSPECT_ARTICLE_STYLE_RULES,
        execution: "read",
        allowedContext: "article",
        input: EDITORIAL_CAPABILITY_INPUT.NONE,
        result: "style-rules",
        retry: "transient-read",
        activity: "rules"
    },
    {
        id: EDITORIAL_CAPABILITY.INSPECT_TRANSLATIONS,
        execution: "read",
        allowedContext: "article",
        input: EDITORIAL_CAPABILITY_INPUT.NONE,
        result: "translations",
        retry: "transient-read",
        activity: "translations"
    },
    {
        id: EDITORIAL_CAPABILITY.RENAME_ARTICLE,
        execution: "action",
        allowedContext: "article",
        input: EDITORIAL_CAPABILITY_INPUT.TITLE,
        result: "article",
        retry: "never",
        activity: "rename"
    },
    {
        id: EDITORIAL_CAPABILITY.CHANGE_ARTICLE_LANGUAGE,
        execution: "action",
        allowedContext: "article",
        input: EDITORIAL_CAPABILITY_INPUT.LANGUAGE,
        result: "article",
        retry: "never",
        activity: "language"
    },
    {
        id: EDITORIAL_CAPABILITY.ASSIGN_PUBLISHING_PROFILE,
        execution: "action",
        allowedContext: "article",
        input: EDITORIAL_CAPABILITY_INPUT.PUBLISHING_PROFILE,
        result: "article",
        retry: "never",
        activity: "assignPublishing"
    },
    {
        id: EDITORIAL_CAPABILITY.SET_ARTICLE_STYLE_RULES,
        execution: "action",
        allowedContext: "article",
        input: EDITORIAL_CAPABILITY_INPUT.STYLE_RULES,
        result: "style-rules",
        retry: "never",
        activity: "updateRules"
    },
    {
        id: EDITORIAL_CAPABILITY.ADD_REVISION_TO_STYLE_CORPUS,
        execution: "action",
        allowedContext: "article",
        input: EDITORIAL_CAPABILITY_INPUT.NONE,
        result: "style-corpus",
        retry: "never",
        activity: "addCorpus"
    },
    {
        id: EDITORIAL_CAPABILITY.REBUILD_STYLE_PROFILE,
        execution: "action",
        allowedContext: "article",
        input: EDITORIAL_CAPABILITY_INPUT.NONE,
        prerequisite: "style-corpus",
        result: "style-corpus",
        retry: "never",
        activity: "rebuild"
    },
    {
        id: EDITORIAL_CAPABILITY.REJECT_TRANSLATION,
        execution: "action",
        allowedContext: "article",
        input: EDITORIAL_CAPABILITY_INPUT.ARTIFACT_ID,
        result: "translations",
        retry: "never",
        activity: "rejectTranslation"
    },
    {
        id: EDITORIAL_CAPABILITY.GENERATE_PROPOSAL,
        execution: "artifact",
        allowedContext: "article",
        selectionCompatible: true,
        input: EDITORIAL_CAPABILITY_INPUT.PROPOSAL_OPERATION,
        result: "proposal",
        retry: "never",
        activity: "prepareProposal"
    },
    {
        id: EDITORIAL_CAPABILITY.GENERATE_FINDING_CORRECTIONS,
        execution: "artifact",
        allowedContext: "article",
        input: EDITORIAL_CAPABILITY_INPUT.FINDING_IDS,
        result: "proposal",
        retry: "never",
        activity: "corrections"
    },
    {
        id: EDITORIAL_CAPABILITY.FACT_CHECK,
        execution: "artifact",
        allowedContext: "article",
        selectionCompatible: true,
        input: EDITORIAL_CAPABILITY_INPUT.NONE,
        result: "fact-check",
        retry: "never",
        activity: "claims"
    },
    {
        id: EDITORIAL_CAPABILITY.STYLE_REVIEW,
        execution: "artifact",
        allowedContext: "article",
        selectionCompatible: true,
        input: EDITORIAL_CAPABILITY_INPUT.NONE,
        prerequisite: "style-corpus",
        result: "style-review",
        retry: "never",
        activity: "style"
    },
    {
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
