# Article Workspace inventory

[Contracts, persistence and scenarios](../../../product-model/areas/article-workspace.json) · Regenerate with `npm run product:docs -- article-workspace`.
<!-- Generated from model SHA-256 70a6641cdaec80048c8ba22a4fbf12780b639feeda48e179fd52b752d1421a00 -->

| ID | Feature | Status | Related capabilities |
|---|---|---|---|
| workspace.editor.notes | Separate passage editor notes with quiet footnote markers | Implemented | — |
| workspace.library.attention | Quiet per-Article attention indicators | Implemented | — |
| workspace.editor.context-menu | Editor actions and explicit selection Skill preparation | Implemented | — |
| workspace.assistant.selection-context | Bounded read-only neighboring selection context | Implemented | — |
| workspace.editor.spelling | Local native spelling indicators and explicit suggestions | Implemented | — |
| workspace.shell.three-column-layout | Three-column desktop shell with independently collapsible and resizable supporting panels | Implemented | — |
| workspace.shell.focus-mode | Focus mode hides both supporting panels without changing Article data | Implemented | — |
| workspace.library.article-navigation | Create, search, select, archive, pin, and list Article groups | Implemented | — |
| workspace.assistant.explicit-request | Persisted conversation, explicit Quick actions, selection scope, streaming, cancellation, and recovery | Implemented | — |
| workspace.assistant.conversational-edits | Explicit reply replacement and opt-in direct edits | Implemented | — |
| workspace.assistant.conversation-checkpoints | Author-message conversation checkpoints with Composer restoration | Implemented | — |
| workspace.empty.create-article | Quiet empty state creates an Article using the configured default language | Implemented | — |
| workspace.header.article-metadata | Title, Revision promotion, focus mode, archive, and confirmed Article deletion | Implemented | — |
| workspace.navigation.views | Four keyboard-operable Workspace Views with Proposal Review inside Write | Implemented | — |
| workspace.editor.markdown-surface | Constrained Markdown writing surface with formatting toolbar and safe rich-text paste conversion | Implemented | — |
| workspace.draft.checkpoint | Debounced current Draft checkpoints with switch, Settings-entry, and page-hide flushing | Implemented | — |
| workspace.draft.promotion | Explicit promotion of the exact Current Draft checkpoint into one immutable Revision | Implemented | — |
| workspace.draft.conflict-recovery | Recoverable Draft and Revision conflict resolution without replacing local text implicitly | Implemented | — |
| workspace.proposal.explicit-acceptance | Summarized decision-based Proposal review with bulk actions, preservation warnings, fallback, and explicit immutable Revision acceptance | Implemented | editorial-workflows.proposal-lifecycle, editorial-workflows.ai-safety |
| workspace.revisions.history-and-restore | Immutable newest-first Revision history, read-only preview, and confirmed restoration | Implemented | — |
| workspace.findings.advisory-results | Revision-tied advisory Fact Check and local Style Profile results with stale indication | Implemented | history-and-publishing.fact-check-findings, history-and-publishing.style-corpus |
| workspace.translations.linked-article | Explicit creation of an independently recoverable linked translation Article | Implemented | history-and-publishing.translations, editorial-workflows.translation-request |
| workspace.publishing.guidance | Article language, explicit Markdown and plain-text copying, and Article-specific character guidance | Implemented | history-and-publishing.publishing-copy, settings.publishing-profiles |
