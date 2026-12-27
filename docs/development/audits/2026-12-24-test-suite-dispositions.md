# Semantic test review - 2026-12-24

The [audit](2026-12-24-test-suite-audit.md) records verification and runner counts.
The groups below cover the 366 remaining suites. Both cases from the removed
the former landing-localization test source moved to `scripts/site/landing-languages.test.mjs`
to reuse localized pages.

The subsequent [partial-overlap ledger](2026-12-24-partial-overlap-pairs.md)
accounts for all 117 original assertion-overlap pairs, including the 18 full
assertion subsets. It identifies actual fixture/lifecycle changes separately
from retained branch and safety assertions. The broad ownership groups below
remain coverage dispositions, not claims that those suites were rewritten.

## Method

The current body scan extracts exercised calls and complete assertion expressions
from 1,327 test callbacks. It compares assertion sets, preserving literal inputs,
and flags pairs sharing at least two assertions and 60% of the smaller assertion
set. The first pass produced 117 candidate pairs. This is candidate discovery,
not an automatic Keep/Delete decision: equal outcomes can protect different
inputs, entry points, persisted effects or execution environments.

Compiler-resolved call signatures and JSX bindings identify exercised production
symbols in 324 suites. The remaining 42 primarily use browser/native APIs,
subprocess checkers, injected helpers or RuleTester fixture tables; their owners
are recorded by boundary below, not inferred from an arbitrary shared-barrel
consumer. Candidate pairs are triaged in their behavior buckets, comparing
setup/input differences and persisted or observable effects. The detailed
ambiguous groups below explain why shared assertion subsets are retained.

## Reviewed ambiguous groups

| Actual owner / boundary | Decision and concrete reason |
| --- | --- |
| Assistant Lexical composer in browser Author journeys | Keep Backspace token deletion and pointer removal while retaining guidance. Shared assertions describe the chip, but the input events and preservation failure differ. |
| `RevisionHistoryView` file export | Keep lazy-loaded historical bodies and already-cached snapshots. Both call `saveRevision(old, 1)` without restoring, but only the former exercises the asynchronous body loader. The cached case passes the current Revision object to the view. Checking its content after export detects in-place mutation even if the view never calls `select`. |
| `TranslationsView` freshness | Keep same-language result selection and cross-language selection. Both toggle Edit, but one selects a result ID through the result menu while the other switches language through controlled selection props. |
| `AssistantTimeline` scroll scheduling | Keep idle history arrival and streaming-to-idle completion. The completion case also checks that an intervening render does not cancel the queued frame; history hydration has a different triggering transition. |
| `runWithModelRecovery` | Keep Retry-After ceilings, retry-disabled policy, non-replay-safe requests and unknown/incomplete outcomes. Equal one-attempt/no-sleep assertions protect separate classifier and policy branches. |
| Website analytics | Keep missing delivery key, Do Not Track and Global Privacy Control. The same disabled result has three independent prerequisites. |
| Landing localizer | Consolidate DOM setup, remove the duplicate nonempty image-alt reflection assertion, reuse the English catalog fixture and fetch each locale fixture once per loop. Retain metadata, unsupported-language, missing-message and accepted/rejected semantics cases. |
| Shared Assistant contracts | Remove only runtime assertions about locally constructed values. Restore all six original `satisfies` examples in a typechecked fixture builder in the already included test file, outside runtime test registration. |
| Linux packaging: Forge configuration and `.github/workflows/desktop-verification.yml` (previously `electron-linux.yml`) | Keep executable version and installer identity, Debian launcher/icon, acceptance runner, desktop validation, checksums, always-retained evidence and sandbox prohibition. Windows unit/package checks cannot establish these Linux workflow guarantees. The workflow independently installs and validates Debian output, executes packaged Debian and AppImage journeys and uploads evidence on failure. |
| SDK stream retry adapter | Keep zero-policy, partial-text, partial-tool-input, continuation, first-chunk timeout and post-token idle timeout cases. `AiSdkModelStreamExecutor` has independent `replaySafe`, `hasOutput`, timeout-abort and finish-state gates before calling `waitForModelRetry`; identical attempt counts do not imply equal protection. |
| Budgeted SDK models | Keep malformed usage and aborted late results separately: the first validates conservative settlement of invalid token totals; the latter rejects an otherwise valid result after abort and retains its reservation. Concurrent streaming adds reservation-before-await and missing finish-usage protection. |
| Native destructive Settings actions | Keep cancelled restore, cancelled delete, backup failure, missing backup directory and filesystem-root rejection. They invoke different entry points or fail at different preconditions. Repeated untouched-data assertions are essential safety postconditions, not reasons to merge cases. |
| Timed Fact Check adapter | Keep rejected provider promises, already-aborted successful providers and throwing diagnostic writers. They respectively preserve original error identity, prevent false success records and isolate diagnostics from provider results. |
| Key binding provider | Keep Node reserved-shortcut policy and jsdom hook interception. The hook test dispatches a non-Latin physical KeyN event on a textarea and verifies capture prevents its editable listener; the pure policy test cannot exercise that phase ordering. |
| Application results and Article operations | Keep generic safe status/parameter mapping, tolerant-versus-strict Settings normalization and publishing write prevention, Article/Draft conflict payload identity, and failed Revision saves preventing title generation. Their owners are `unwrapApplicationResult`, Settings normalizers, `PublishingService`, `runArticleOperation` and `ArticleService.saveRevisionWithDescription`, not a single interchangeable Result constructor. |
| Pending native restore | Keep database rollback, successful completion and combined Skill/database restoration. The first invokes rollback and asserts failed recovery telemetry; the second invokes complete and asserts successful telemetry; the third exercises Skill backup detection and filesystem restoration. Shared restored-database assertions alone do not subsume these paths. |
| Author Skill changes | Keep explicit rollback and startup journal recovery. One calls `rollbackChange` on its returned change token, including conflict/hash validation; the other recreates `AuthorSkillService` and recovers an interrupted replacement through the journal. Equal restored content/history lengths are different entry-point guarantees. |

## Shared contracts: reviewed source groups

All 15 shared suites retain their actual contract boundaries:

- `application/health.test.ts`: positive transport parsing and malformed response
  rejection protect opposite branches of `parseHealthResponse`, consumed by the
  HTTP application client.
- `assistant/assistant.test.ts`: `editorialOperationSkillMap` compatibility and
  `isAssistantEvent` activity/claim validation remain. Compiler fixtures keep the
  original six `satisfies` checks; an isolated invalid numeric source produces
  TypeScript error 2322. Neither window closing nor Article file storage owns
  these contracts.
- `articles/article-files.test.ts`: UTF-8, BOM/newline normalization, byte bounds,
  filename/title fallback and path-free finite request validation are separate
  from browser chooser or native storage behavior.
- `articles/notes/editor-notes.test.ts`: unique exact anchors, selection overlap
  and untrusted mutation bounds remain. Persistence and editor-range tests use
  these primitives but do not exhaust ambiguous/missing anchor inputs.
- `articles/revision/revisions.test.ts` and
  `articles/revision/proposal-replacements.test.ts`: grouping, independent partial
  acceptance, paragraph spacing and long-input alignment differ from replacement
  metadata validation and empty/manual Author replacement semantics.
- `cross-cutting/sequence-matches.test.ts`: the exhaustive small reference oracle
  protects tie choices; the long repeated-token input crosses packed-word
  boundaries absent from that oracle's small input space.
- `cross-cutting/result.test.ts`: success/undefined values and failure detail
  identity remain the constructor contract. Service/HTTP conflict tests add
  error mapping and write prevention rather than replacing this primitive.
- `cross-cutting/key-bindings.test.ts`: normalization, platform display,
  unassignment, conflicts and native allowlist remain distinct from renderer DOM
  interception and native shell dispatch.
- `cross-cutting/writing-language.test.ts`: free-form Article targets differ
  intentionally from canonical typography language codes; controls and service
  callers do not replace malformed/control-character input coverage.
- `publishing/publishing.test.ts`: advisory thresholds, Markdown/plain-text
  conversion and Unicode scalar counting are separate supported guarantees.
- `settings/settings.test.ts`: stored theme validation and system resolution
  remain primitive contracts used by App appearance selection.
- `style/resolve-typography.test.ts` and `style/typography-validation.test.ts`:
  inherited language/Article scopes and preset activation differ from malformed,
  duplicate and cycling rule validation. Saved effective-rule validation adds
  atomic persistence at a separate boundary.
- `telemetry/telemetry.test.ts`: event allowlists, finite stage values,
  private-field rejection and absent-observer behavior remain. Queue, consent
  and network tests cannot substitute for these schema inputs.

## Limits of the analysis

The comparison preserves literal inputs and is deliberately broad about common
postconditions. It is not proof that no semantic redundancy remains: renamed
fixtures and different expression forms can evade assertion-set matching.
RuleTester code/output/errors tables and browser/process entry points require
their own boundary interpretation. Retained-case decisions favor independent
inputs, authority and recovery paths over a numerical removal target.

## Complete suite membership by reviewed boundary

Membership is mechanically enumerated; the boundary reasons are explicit review decisions, not imported-module guesses. These groups cover the 366 remaining sources; the removed landing source maps to its six-case survivor in the main audit.

### Shared contracts (15 suites)

Contract-specific dispositions are recorded above. Preserve schema branches, Unicode and bounds, independent grouping/partial acceptance, native allowlists and language inheritance; only the self-asserting runtime fixture registration is removed.

- [packages/shared/tests/application/health.test.ts](../../../packages/shared/tests/application/health.test.ts)
- [packages/shared/tests/articles/article-files.test.ts](../../../packages/shared/tests/articles/article-files.test.ts)
- [packages/shared/tests/articles/notes/editor-notes.test.ts](../../../packages/shared/tests/articles/notes/editor-notes.test.ts)
- [packages/shared/tests/articles/revision/proposal-replacements.test.ts](../../../packages/shared/tests/articles/revision/proposal-replacements.test.ts)
- [packages/shared/tests/articles/revision/revisions.test.ts](../../../packages/shared/tests/articles/revision/revisions.test.ts)
- [packages/shared/tests/assistant/contracts/assistant.test.ts](../../../packages/shared/tests/assistant/contracts/assistant.test.ts)
- [packages/shared/tests/cross-cutting/keyboard/key-bindings.test.ts](../../../packages/shared/tests/cross-cutting/keyboard/key-bindings.test.ts)
- [packages/shared/tests/cross-cutting/results/result.test.ts](../../../packages/shared/tests/cross-cutting/results/result.test.ts)
- [packages/shared/tests/cross-cutting/sequences/sequence-matches.test.ts](../../../packages/shared/tests/cross-cutting/sequences/sequence-matches.test.ts)
- [packages/shared/tests/cross-cutting/languages/writing-language.test.ts](../../../packages/shared/tests/cross-cutting/languages/writing-language.test.ts)
- [packages/shared/tests/publishing/publishing.test.ts](../../../packages/shared/tests/publishing/publishing.test.ts)
- [packages/shared/tests/settings/settings.test.ts](../../../packages/shared/tests/settings/settings.test.ts)
- [packages/shared/tests/style/policies/resolve-typography.test.ts](../../../packages/shared/tests/style/policies/resolve-typography.test.ts)
- [packages/shared/tests/style/validation/typography-validation.test.ts](../../../packages/shared/tests/style/validation/typography-validation.test.ts)
- [packages/shared/tests/telemetry/telemetry.test.ts](../../../packages/shared/tests/telemetry/telemetry.test.ts)

### Script lint-rule fixtures (7 suites)

RuleTester code/output/error fixtures exercise distinct AST node forms, callable versus data properties, threshold boundaries, comments, CRLF and safe autofix behavior. Equivalent error text across syntax forms is not equivalent parser/fixer protection.

- [scripts/checks/style/blank-line-before-return.test.mjs](../../../scripts/checks/style/blank-line-before-return.test.mjs)
- [scripts/checks/style/conditional-braces.test.mjs](../../../scripts/checks/style/conditional-braces.test.mjs)
- [scripts/checks/style/consistent-branch-object-layout.test.mjs](../../../scripts/checks/style/consistent-branch-object-layout.test.mjs)
- [scripts/checks/style/max-data-properties.test.mjs](../../../scripts/checks/style/max-data-properties.test.mjs)
- [scripts/checks/style/max-interface-methods.test.mjs](../../../scripts/checks/style/max-interface-methods.test.mjs)
- [scripts/checks/style/multiline-list-layout.test.mjs](../../../scripts/checks/style/multiline-list-layout.test.mjs)
- [scripts/checks/style/no-behavior-comments.test.mjs](../../../scripts/checks/style/no-behavior-comments.test.mjs)

### Script architecture and source checkers (7 suites)

Keep positive and negative fixture repositories: aliases, dynamic/type/value imports, missing/stale records, changed versus untouched scopes, invalid evidence markers and failure diagnostics. Each checker has a different source graph or contract; subprocess status equality does not replace its input fixtures.

- [scripts/checks/documentation/check-agent-docs.test.mjs](../../../scripts/checks/documentation/check-agent-docs.test.mjs)
- [scripts/checks/source/check-data-properties.test.mjs](../../../scripts/checks/source/check-data-properties.test.mjs)
- [scripts/localization/check-locale-topology.test.mjs](../../../scripts/localization/check-locale-topology.test.mjs)
- [scripts/checks/architecture/model-call-inventory.test.mjs](../../../scripts/checks/architecture/model-call-inventory.test.mjs)
- [scripts/product-model/product-model.test.mjs](../../../scripts/product-model/product-model.test.mjs)
- [scripts/checks/architecture/server-architecture-boundaries.test.mjs](../../../scripts/checks/architecture/server-architecture-boundaries.test.mjs)
- [scripts/checks/architecture/web-import-boundaries.test.mjs](../../../scripts/checks/architecture/web-import-boundaries.test.mjs)

### Public site localization and navigation (6 suites)

Keep accepted/rejected example semantics, catalog keys, metadata, locale-preserving navigation, missing content, glossary table escaping/ordering, screenshot link fallback/focus and reduced motion. Landing DOM setup is shared; independent cases and error names remain.

- [scripts/localization/format-ui-terminology-table.test.mjs](../../../scripts/localization/format-ui-terminology-table.test.mjs)
- [scripts/localization/generate-ui-terminology.test.mjs](../../../scripts/localization/generate-ui-terminology.test.mjs)
- [scripts/site/guide-locales.test.mjs](../../../scripts/site/guide-locales.test.mjs)
- [scripts/site/guide-navigation.test.mjs](../../../scripts/site/guide-navigation.test.mjs)
- [scripts/site/landing-languages.test.mjs](../../../scripts/site/landing-languages.test.mjs)
- [scripts/site/workspace-screenshot.test.mjs](../../../scripts/site/workspace-screenshot.test.mjs)

### Website analytics and built-module graph (3 suites)

Keep independent privacy preferences, missing key, initializer-once and explicit download events. Source production guards and inline-counter prohibitions are not subsumed by production bundle reachability. Graph traversal cycles and unrelated assets protect the checker itself.

- [scripts/site/google-analytics.test.mjs](../../../scripts/site/google-analytics.test.mjs)
- [scripts/site/site-module-graph.test.mjs](../../../scripts/site/site-module-graph.test.mjs)
- [scripts/site/website-analytics.test.mjs](../../../scripts/site/website-analytics.test.mjs)

### Verification orchestration (3 suites)

Keep base/head/working-tree comparison, every static failure being collected, test gating, Windows packaging before desktop and Linux executable prerequisites. A passing command cannot prove these failure-ordering contracts.

- [scripts/verification/source-change-comparison.test.mjs](../../../scripts/verification/source-change-comparison.test.mjs)
- [scripts/verification/verification-checklist.test.mjs](../../../scripts/verification/verification-checklist.test.mjs)
- [scripts/verification/verify-pr.test.mjs](../../../scripts/verification/verify-pr.test.mjs)

### Release evidence and publication (15 suites)

Keep evidence collection, bounded lossless subdivision, citation normalization/correction, security classification, approval/source binding, resumable validated checkpoints, version/channel identity and platform completeness. Collector, model-response validation, console approval and remote publication are separate boundaries; matching rejection outcomes do not justify removing a stage.

- [scripts/verification/explain-test-changes.test.mjs](../../../scripts/verification/explain-test-changes.test.mjs)
- [scripts/release/finalize-release.test.mjs](../../../scripts/release/finalize-release.test.mjs)
- [scripts/release/notes/generation/generate-release-notes.test.mjs](../../../scripts/release/notes/generation/generate-release-notes.test.mjs)
- [scripts/release/notes/publish-release-notes.test.mjs](../../../scripts/release/notes/publish-release-notes.test.mjs)
- [scripts/release/release-flow.test.mjs](../../../scripts/release/release-flow.test.mjs)
- [scripts/release/notes/review/release-notes-adaptive-review.test.mjs](../../../scripts/release/notes/review/release-notes-adaptive-review.test.mjs)
- [scripts/release/notes/generation/release-notes-cascade.test.mjs](../../../scripts/release/notes/generation/release-notes-cascade.test.mjs)
- [scripts/release/notes/evidence/release-notes-citations.test.mjs](../../../scripts/release/notes/evidence/release-notes-citations.test.mjs)
- [scripts/release/notes/evidence/release-notes-context.test.mjs](../../../scripts/release/notes/evidence/release-notes-context.test.mjs)
- [scripts/release/notes/evidence/release-notes-evidence-policy.test.mjs](../../../scripts/release/notes/evidence/release-notes-evidence-policy.test.mjs)
- [scripts/release/notes/evidence/release-notes-history.test.mjs](../../../scripts/release/notes/evidence/release-notes-history.test.mjs)
- [scripts/release/notes/evidence/release-notes-locale-context.test.mjs](../../../scripts/release/notes/evidence/release-notes-locale-context.test.mjs)
- [scripts/release/notes/release-notes.test.mjs](../../../scripts/release/notes/release-notes.test.mjs)
- [scripts/release/release-progress.test.mjs](../../../scripts/release/release-progress.test.mjs)
- [scripts/release/release.test.mjs](../../../scripts/release/release.test.mjs)

### Packaging metadata and acceptance (3 suites)

Keep exact release/package identity, numeric Windows metadata, installer digest and URLs, Debian executable/icon configuration, pinned Linux acceptance and sandbox/evidence checks. Actual Linux workflow ownership is recorded above; Windows packaging cannot replace installed Linux acceptance.

- [scripts/release/check-electron-release-tag.test.mjs](../../../scripts/release/check-electron-release-tag.test.mjs)
- [scripts/desktop/electron-linux-packaging.test.mjs](../../../scripts/desktop/electron-linux-packaging.test.mjs)
- [scripts/release/generate-winget-manifests.test.mjs](../../../scripts/release/generate-winget-manifests.test.mjs)

### Evaluation tooling and provenance (7 suites)

Keep release-baseline ancestry/channel selection, dirty/stale evidence rejection, report fingerprints, repeated failed samples, simulated versus real failure classification, unknown cost, offline dashboard and impact selection. Equal readiness results protect independent source/version/usage inputs.

- [scripts/evaluation/release/assistant-evaluation-baseline.test.mjs](../../../scripts/evaluation/release/assistant-evaluation-baseline.test.mjs)
- [scripts/evaluation/reporting/assistant-evaluation-dashboard.test.mjs](../../../scripts/evaluation/reporting/assistant-evaluation-dashboard.test.mjs)
- [scripts/evaluation/release/assistant-evaluation-impact.test.mjs](../../../scripts/evaluation/release/assistant-evaluation-impact.test.mjs)
- [scripts/evaluation/offline/assistant-evaluation-offline.test.mjs](../../../scripts/evaluation/offline/assistant-evaluation-offline.test.mjs)
- [scripts/evaluation/release/assistant-evaluation-presentation-impact.test.mjs](../../../scripts/evaluation/release/assistant-evaluation-presentation-impact.test.mjs)
- [scripts/evaluation/release/assistant-evaluation-release.test.mjs](../../../scripts/evaluation/release/assistant-evaluation-release.test.mjs)
- [scripts/evaluation/provenance/assistant-evaluation-source-provenance.test.mjs](../../../scripts/evaluation/provenance/assistant-evaluation-source-provenance.test.mjs)

### Browser application journeys (27 suites)

Keep persisted Author workflows, pending-operation responsiveness, keyboard/focus/layout journeys, source/result freshness and real download/upload boundaries. HTTP service state after reload is additional evidence to mocked component callbacks. Pointer and keyboard actions and same-result versus cross-language selection are distinct inputs.

- [e2e/browser/workspace/archived-article.spec.ts](../../../e2e/browser/workspace/archived-article.spec.ts)
- [e2e/browser/assistant/article-alternatives.spec.ts](../../../e2e/browser/assistant/article-alternatives.spec.ts)
- [e2e/browser/workspace/article-attention.spec.ts](../../../e2e/browser/workspace/article-attention.spec.ts)
- [e2e/browser/articles/article-files.spec.ts](../../../e2e/browser/articles/article-files.spec.ts)
- [e2e/browser/articles/article-title.spec.ts](../../../e2e/browser/articles/article-title.spec.ts)
- [e2e/browser/assistant/assistant-alternatives.spec.ts](../../../e2e/browser/assistant/assistant-alternatives.spec.ts)
- [e2e/browser/assistant/assistant-evaluation-dashboard.spec.mjs](../../../e2e/browser/assistant/assistant-evaluation-dashboard.spec.mjs)
- [e2e/browser/workspace/author-journeys.spec.ts](../../../e2e/browser/workspace/author-journeys.spec.ts)
- [e2e/browser/articles/editor-notes.spec.ts](../../../e2e/browser/articles/editor-notes.spec.ts)
- [e2e/browser/settings/interface-locales.spec.ts](../../../e2e/browser/settings/interface-locales.spec.ts)
- [e2e/browser/workspace/library-rail.spec.ts](../../../e2e/browser/workspace/library-rail.spec.ts)
- [e2e/browser/articles/quick-start.spec.ts](../../../e2e/browser/articles/quick-start.spec.ts)
- [e2e/browser/assistant/selection-context.spec.ts](../../../e2e/browser/assistant/selection-context.spec.ts)
- [e2e/browser/settings/settings-availability.spec.ts](../../../e2e/browser/settings/settings-availability.spec.ts)
- [e2e/browser/settings/settings-keyboard.spec.ts](../../../e2e/browser/settings/settings-keyboard.spec.ts)
- [e2e/browser/settings/settings-scroll.spec.ts](../../../e2e/browser/settings/settings-scroll.spec.ts)
- [e2e/browser/skills/skill-recovery.spec.ts](../../../e2e/browser/skills/skill-recovery.spec.ts)
- [e2e/browser/style-profile/style-profile-layout.spec.ts](../../../e2e/browser/style-profile/style-profile-layout.spec.ts)
- [e2e/browser/style-profile/style-profile-scroll.spec.ts](../../../e2e/browser/style-profile/style-profile-scroll.spec.ts)
- [e2e/browser/translations/translation-custom-language.spec.ts](../../../e2e/browser/translations/translation-custom-language.spec.ts)
- [e2e/browser/translations/translation-freshness.spec.ts](../../../e2e/browser/translations/translation-freshness.spec.ts)
- [e2e/browser/translations/translation-progress.spec.ts](../../../e2e/browser/translations/translation-progress.spec.ts)
- [e2e/browser/translations/translation-protected-content.spec.ts](../../../e2e/browser/translations/translation-protected-content.spec.ts)
- [e2e/browser/typography/typography-languages.spec.ts](../../../e2e/browser/typography/typography-languages.spec.ts)
- [e2e/browser/typography/typography-rules.spec.ts](../../../e2e/browser/typography/typography-rules.spec.ts)
- [e2e/browser/workspace/workspace-resize.spec.ts](../../../e2e/browser/workspace/workspace-resize.spec.ts)
- [e2e/browser/typography/writing-language.spec.ts](../../../e2e/browser/typography/writing-language.spec.ts)

### Native Electron journeys (12 suites)

Keep packaged preload/IPC, native dialogs and cancellation/errors, restart recovery, file-scheme parser workers, installed dictionaries, updates and first visible launch. These cannot be replaced by browser journeys or injected adapter units. The visible native spelling-marker skip remains explicit.

- [e2e/desktop/assistant/electron-article-alternatives.spec.ts](../../../e2e/desktop/assistant/electron-article-alternatives.spec.ts)
- [e2e/desktop/articles/electron-article-files.spec.ts](../../../e2e/desktop/articles/electron-article-files.spec.ts)
- [e2e/desktop/assistant/electron-assistant.spec.ts](../../../e2e/desktop/assistant/electron-assistant.spec.ts)
- [e2e/desktop/settings/electron-backups.spec.ts](../../../e2e/desktop/settings/electron-backups.spec.ts)
- [e2e/desktop/articles/electron-editor-notes.spec.ts](../../../e2e/desktop/articles/electron-editor-notes.spec.ts)
- [e2e/desktop/settings/electron-personal-dictionary-backup.spec.ts](../../../e2e/desktop/settings/electron-personal-dictionary-backup.spec.ts)
- [e2e/desktop/skills/electron-skill-recovery.spec.ts](../../../e2e/desktop/skills/electron-skill-recovery.spec.ts)
- [e2e/desktop/settings/electron-spelling.spec.ts](../../../e2e/desktop/settings/electron-spelling.spec.ts)
- [e2e/desktop/lifecycle/electron-startup.spec.ts](../../../e2e/desktop/lifecycle/electron-startup.spec.ts)
- [e2e/desktop/typography/electron-typography.spec.ts](../../../e2e/desktop/typography/electron-typography.spec.ts)
- [e2e/desktop/updates/electron-update-transport.spec.ts](../../../e2e/desktop/updates/electron-update-transport.spec.ts)
- [e2e/desktop/updates/electron-updates.spec.ts](../../../e2e/desktop/updates/electron-updates.spec.ts)

### Electron recovery filesystem transactions (5 suites)

Keep restore complete versus rollback, interrupted startup, source integrity, legacy inputs, personal-word additions/rollback, immutable Skill history and AppImage replacement recovery. Final restored bytes alone do not cover the independent filesystem phases or native dictionary mutations.

- [packages/electron/tests/infrastructure/recovery/restoration/appimage-replacement.test.ts](../../../packages/electron/tests/infrastructure/recovery/restoration/appimage-replacement.test.ts)
- [packages/electron/tests/infrastructure/recovery/backups/author-skill-backup.test.ts](../../../packages/electron/tests/infrastructure/recovery/backups/author-skill-backup.test.ts)
- [packages/electron/tests/infrastructure/recovery/legacy-migration.test.ts](../../../packages/electron/tests/infrastructure/recovery/legacy-migration.test.ts)
- [packages/electron/tests/infrastructure/recovery/restoration/pending-restore.test.ts](../../../packages/electron/tests/infrastructure/recovery/restoration/pending-restore.test.ts)
- [packages/electron/tests/infrastructure/recovery/backups/personal-dictionary-backup.test.ts](../../../packages/electron/tests/infrastructure/recovery/backups/personal-dictionary-backup.test.ts)

### Electron telemetry and window policy (5 suites)

Keep context isolation/sandbox/navigation policy, window restoration, dictionary lifecycle and bounded untrusted IPC inputs; separately retain consent generations, queue expiry/install identity and delivery cancellation/retry. Server schema tests do not cover main-process sender authority or disk/network lifecycle.

- [packages/electron/tests/infrastructure/telemetry/telemetry-owner.test.ts](../../../packages/electron/tests/infrastructure/telemetry/telemetry-owner.test.ts)
- [packages/electron/tests/infrastructure/telemetry/telemetry-queue.test.ts](../../../packages/electron/tests/infrastructure/telemetry/telemetry-queue.test.ts)
- [packages/electron/tests/infrastructure/window/spelling-session.test.ts](../../../packages/electron/tests/infrastructure/window/spelling-session.test.ts)
- [packages/electron/tests/infrastructure/window/window-policy.test.ts](../../../packages/electron/tests/infrastructure/window/window-policy.test.ts)
- [packages/electron/tests/infrastructure/window/window-state.test.ts](../../../packages/electron/tests/infrastructure/window/window-state.test.ts)

### Electron Settings and shutdown (6 suites)

Keep native confirmation/cancel, overlap and root rejection, failed backup preventing deletion, event-loop yielding, periodic backup retention, dictionary/Skill bundles and matching renderer close checkpoints. Similar untouched-data assertions guard different destructive preconditions.

- [packages/electron/tests/application/lifecycle/close-coordinator.test.ts](../../../packages/electron/tests/application/lifecycle/close-coordinator.test.ts)
- [packages/electron/tests/presentation/settings/backups/automatic-backup-events.test.ts](../../../packages/electron/tests/presentation/settings/backups/automatic-backup-events.test.ts)
- [packages/electron/tests/presentation/settings/backups/desktop-backup-scheduler.test.ts](../../../packages/electron/tests/presentation/settings/backups/desktop-backup-scheduler.test.ts)
- [packages/electron/tests/presentation/settings/backups/desktop-native-backup.test.ts](../../../packages/electron/tests/presentation/settings/backups/desktop-native-backup.test.ts)
- [packages/electron/tests/presentation/settings/desktop-settings.backups.test.ts](../../../packages/electron/tests/presentation/settings/desktop-settings.backups.test.ts)
- [packages/electron/tests/presentation/settings/desktop-settings.delete.test.ts](../../../packages/electron/tests/presentation/settings/desktop-settings.delete.test.ts)

### Electron update adapters (6 suites)

Keep release channel/version/product selection, downloaded bytes and digest verification, explicit prepare/apply, instance-lock restart ordering and consent-bound discovery. Discovery, download, filesystem replacement and relaunch are separate owners.

- [packages/electron/tests/presentation/updates/appimage-update-coordinator.test.ts](../../../packages/electron/tests/presentation/updates/appimage-update-coordinator.test.ts)
- [packages/electron/tests/presentation/updates/contracts/appimage-update-metadata.test.ts](../../../packages/electron/tests/presentation/updates/contracts/appimage-update-metadata.test.ts)
- [packages/electron/tests/presentation/updates/adapters/appimage-updater.test.ts](../../../packages/electron/tests/presentation/updates/adapters/appimage-updater.test.ts)
- [packages/electron/tests/presentation/updates/network/desktop-update-releases.test.ts](../../../packages/electron/tests/presentation/updates/network/desktop-update-releases.test.ts)
- [packages/electron/tests/presentation/updates/desktop-updates.test.ts](../../../packages/electron/tests/presentation/updates/desktop-updates.test.ts)
- [packages/electron/tests/presentation/updates/recovery/restart-appimage.test.ts](../../../packages/electron/tests/presentation/updates/recovery/restart-appimage.test.ts)

### Electron bridges, menus and native messages (8 suites)

Keep finite preload methods and stream payloads, validated editor selection/menu dispatch, native shell allowlists, localized dialogs, packaged instruction/Skill roots and failure telemetry. These own privileged translation of renderer requests, not shared contract construction.

- [packages/electron/tests/presentation/articles/desktop-article-files.test.ts](../../../packages/electron/tests/presentation/articles/desktop-article-files.test.ts)
- [packages/electron/tests/presentation/articles/desktop-editor-menu.test.ts](../../../packages/electron/tests/presentation/articles/desktop-editor-menu.test.ts)
- [packages/electron/tests/presentation/electron-messages.test.ts](../../../packages/electron/tests/presentation/electron-messages.test.ts)
- [packages/electron/tests/presentation/main.test.ts](../../../packages/electron/tests/presentation/main.test.ts)
- [packages/electron/tests/presentation/preload-bridge.test.ts](../../../packages/electron/tests/presentation/preload-bridge.test.ts)
- [packages/electron/tests/presentation/shell/desktop-shell.test.ts](../../../packages/electron/tests/presentation/shell/desktop-shell.test.ts)
- [packages/electron/tests/presentation/telemetry/application-failure-telemetry.test.ts](../../../packages/electron/tests/presentation/telemetry/application-failure-telemetry.test.ts)
- [packages/electron/tests/presentation/telemetry/desktop-telemetry.test.ts](../../../packages/electron/tests/presentation/telemetry/desktop-telemetry.test.ts)

### Server model execution and provider contracts (7 suites)

Keep parent budget reservation/settlement and scope isolation, SDK option propagation, scripted provider protocol/storage/cancellation, retry classification/delays and independent Draft saves during contention. Generic policy tests do not cover SDK streams or real service composition.

- [packages/server/tests/application/model-execution/budgets/model-request-budget.test.ts](../../../packages/server/tests/application/model-execution/budgets/model-request-budget.test.ts)
- [packages/server/tests/application/model-execution/budgets/model-request-context.test.ts](../../../packages/server/tests/application/model-execution/budgets/model-request-context.test.ts)
- [packages/server/tests/infrastructure/model-execution/providers/ai-sdk-provider.test.ts](../../../packages/server/tests/infrastructure/model-execution/providers/ai-sdk-provider.test.ts)
- [packages/server/tests/infrastructure/model-execution/budgets/budgeted-language-model.test.ts](../../../packages/server/tests/infrastructure/model-execution/budgets/budgeted-language-model.test.ts)
- [packages/server/tests/infrastructure/model-execution/recovery/model-call-recovery.test.ts](../../../packages/server/tests/infrastructure/model-execution/recovery/model-call-recovery.test.ts)
- [packages/server/tests/infrastructure/model-execution/providers/provider-contract.test.ts](../../../packages/server/tests/infrastructure/model-execution/providers/provider-contract.test.ts)
- [packages/server/tests/model-execution-roots.test.ts](../../../packages/server/tests/model-execution-roots.test.ts)

### Server SDK stream/generation adapters (3 suites)

Keep emitted-text/tool-input replay gates, continuation replay prohibition, finish reason and usage mapping, pre-first-token versus idle timeouts, structured correction and zero/configured retry propagation. Shared retry policy output equality is not stream-state equivalence.

- [packages/server/tests/infrastructure/model-execution/invocation/ai-sdk-generation-parity.test.ts](../../../packages/server/tests/infrastructure/model-execution/invocation/ai-sdk-generation-parity.test.ts)
- [packages/server/tests/infrastructure/model-execution/invocation/ai-sdk-model-stream-executor.test.ts](../../../packages/server/tests/infrastructure/model-execution/invocation/ai-sdk-model-stream-executor.test.ts)
- [packages/server/tests/infrastructure/model-execution/invocation/ai-sdk-response-policy.test.ts](../../../packages/server/tests/infrastructure/model-execution/invocation/ai-sdk-response-policy.test.ts)

### Server persistence and migration (21 suites)

Keep atomic Draft/Revision conflicts, immutable acceptance/restoration, source-linked translation history, lazy reads, async metadata staleness, reopening, schema migration and sanitized backup/restore. Service and HTTP tests do not exhaust transaction rollback, foreign keys or older on-disk shapes.

- [packages/server/tests/infrastructure/persistence/repositories/articles/article-attention.test.ts](../../../packages/server/tests/infrastructure/persistence/repositories/articles/article-attention.test.ts)
- [packages/server/tests/infrastructure/persistence/migrations/assistant-message-index-migration.test.ts](../../../packages/server/tests/infrastructure/persistence/migrations/assistant-message-index-migration.test.ts)
- [packages/server/tests/infrastructure/persistence/backups/backup-bundle.test.ts](../../../packages/server/tests/infrastructure/persistence/backups/backup-bundle.test.ts)
- [packages/server/tests/infrastructure/persistence/backups/backup-connection-settings.test.ts](../../../packages/server/tests/infrastructure/persistence/backups/backup-connection-settings.test.ts)
- [packages/server/tests/infrastructure/persistence/recovery/browser-restore-recovery.test.ts](../../../packages/server/tests/infrastructure/persistence/recovery/browser-restore-recovery.test.ts)
- [packages/server/tests/infrastructure/persistence/repositories/articles/editor-notes.test.ts](../../../packages/server/tests/infrastructure/persistence/repositories/articles/editor-notes.test.ts)
- [packages/server/tests/infrastructure/persistence/repositories/articles/repositories.article-alternatives.test.ts](../../../packages/server/tests/infrastructure/persistence/repositories/articles/repositories.article-alternatives.test.ts)
- [packages/server/tests/infrastructure/persistence/repositories/articles/repositories.article-lifecycle.test.ts](../../../packages/server/tests/infrastructure/persistence/repositories/articles/repositories.article-lifecycle.test.ts)
- [packages/server/tests/infrastructure/persistence/repositories/articles/repositories.article-titles.test.ts](../../../packages/server/tests/infrastructure/persistence/repositories/articles/repositories.article-titles.test.ts)
- [packages/server/tests/infrastructure/persistence/repositories/assistant/repositories.assistant-records.test.ts](../../../packages/server/tests/infrastructure/persistence/repositories/assistant/repositories.assistant-records.test.ts)
- [packages/server/tests/infrastructure/persistence/repositories/articles/repositories.background-metadata.test.ts](../../../packages/server/tests/infrastructure/persistence/repositories/articles/repositories.background-metadata.test.ts)
- [packages/server/tests/infrastructure/persistence/repositories/articles/repositories.lazy-history.test.ts](../../../packages/server/tests/infrastructure/persistence/repositories/articles/repositories.lazy-history.test.ts)
- [packages/server/tests/infrastructure/persistence/repositories/articles/repositories.proposal-descriptions.test.ts](../../../packages/server/tests/infrastructure/persistence/repositories/articles/repositories.proposal-descriptions.test.ts)
- [packages/server/tests/infrastructure/persistence/repositories/articles/repositories.proposal-edits.test.ts](../../../packages/server/tests/infrastructure/persistence/repositories/articles/repositories.proposal-edits.test.ts)
- [packages/server/tests/infrastructure/persistence/repositories/style/repositories.storage-and-style.test.ts](../../../packages/server/tests/infrastructure/persistence/repositories/style/repositories.storage-and-style.test.ts)
- [packages/server/tests/infrastructure/persistence/repositories/articles/repositories.translation-refresh.test.ts](../../../packages/server/tests/infrastructure/persistence/repositories/articles/repositories.translation-refresh.test.ts)
- [packages/server/tests/infrastructure/persistence/repositories/articles/repositories.translation-results.test.ts](../../../packages/server/tests/infrastructure/persistence/repositories/articles/repositories.translation-results.test.ts)
- [packages/server/tests/infrastructure/persistence/repositories/settings/repositories.typography-languages.test.ts](../../../packages/server/tests/infrastructure/persistence/repositories/settings/repositories.typography-languages.test.ts)
- [packages/server/tests/infrastructure/persistence/repositories/settings/repositories.typography.test.ts](../../../packages/server/tests/infrastructure/persistence/repositories/settings/repositories.typography.test.ts)
- [packages/server/tests/infrastructure/persistence/backups/sqlite-backup-snapshot-creator.test.ts](../../../packages/server/tests/infrastructure/persistence/backups/sqlite-backup-snapshot-creator.test.ts)
- [packages/server/tests/infrastructure/persistence/repositories/settings/typography-recovery.test.ts](../../../packages/server/tests/infrastructure/persistence/repositories/settings/typography-recovery.test.ts)

### Server configuration, lifecycle and diagnostics (6 suites)

Keep credential namespace isolation and safe failures, legacy-directory/junction refusal, configuration parsing, POSIX permissions, listener release/port collision and diagnostic redaction/writer isolation. Native platform skips are not evidence from injected counterparts.

- [packages/server/tests/infrastructure/configuration/config.test.ts](../../../packages/server/tests/infrastructure/configuration/config.test.ts)
- [packages/server/tests/infrastructure/configuration/data-directory.test.ts](../../../packages/server/tests/infrastructure/configuration/data-directory.test.ts)
- [packages/server/tests/infrastructure/configuration/credentials/linux-credential-store.test.ts](../../../packages/server/tests/infrastructure/configuration/credentials/linux-credential-store.test.ts)
- [packages/server/tests/infrastructure/configuration/credentials/windows-credential-store.test.ts](../../../packages/server/tests/infrastructure/configuration/credentials/windows-credential-store.test.ts)
- [packages/server/tests/infrastructure/diagnostics/local-diagnostics.test.ts](../../../packages/server/tests/infrastructure/diagnostics/local-diagnostics.test.ts)
- [packages/server/tests/infrastructure/lifecycle/service-lifecycle.test.ts](../../../packages/server/tests/infrastructure/lifecycle/service-lifecycle.test.ts)

### Server Skills storage and recovery (11 suites)

Keep parser metadata/reference bounds, reserved identities, immutable package snapshots, request-bound journals, explicit rollback versus startup recovery and quarantined evidence while Articles remain available. Filesystem, application authority and composition have different failure inputs.

- [packages/server/tests/application/skills/catalog/assistant-skill-catalog.test.ts](../../../packages/server/tests/application/skills/catalog/assistant-skill-catalog.test.ts)
- [packages/server/tests/application/skills/recovery/services/assistant-skill-recovery-service.test.ts](../../../packages/server/tests/application/skills/recovery/services/assistant-skill-recovery-service.test.ts)
- [packages/server/tests/application/skills/authoring/services/author-skill-service.test.ts](../../../packages/server/tests/application/skills/authoring/services/author-skill-service.test.ts)
- [packages/server/tests/application/skills/packages/create-skill-package.test.ts](../../../packages/server/tests/application/skills/packages/create-skill-package.test.ts)
- [packages/server/tests/application/skills/packages/skill-package-metadata.test.ts](../../../packages/server/tests/application/skills/packages/skill-package-metadata.test.ts)
- [packages/server/tests/application/skills/packages/skill-package-parser.test.ts](../../../packages/server/tests/application/skills/packages/skill-package-parser.test.ts)
- [packages/server/tests/infrastructure/skills/packages/file-assistant-skill-source.test.ts](../../../packages/server/tests/infrastructure/skills/packages/file-assistant-skill-source.test.ts)
- [packages/server/tests/infrastructure/skills/recovery/skill-change-journal.test.ts](../../../packages/server/tests/infrastructure/skills/recovery/skill-change-journal.test.ts)
- [packages/server/tests/infrastructure/skills/recovery/skill-revision-store.test.ts](../../../packages/server/tests/infrastructure/skills/recovery/skill-revision-store.test.ts)
- [packages/server/tests/local-application.skill-recovery.test.ts](../../../packages/server/tests/local-application.skill-recovery.test.ts)
- [packages/server/tests/local-application.skills.test.ts](../../../packages/server/tests/local-application.skills.test.ts)

### Server Assistant request and capability authority (6 suites)

Keep prerequisite precedence, captured selection/retry scope, exact translation target, tool/schema authority parity, bounded discovery and staged mutation authorization. Edit/checkpoint conflicts must stop promotion and metadata generation before writes.

- [packages/server/tests/application/assistant/services/assistant-edit-service.test.ts](../../../packages/server/tests/application/assistant/services/assistant-edit-service.test.ts)
- [packages/server/tests/application/assistant/capabilities/execution/assistant-capability-loop.test.ts](../../../packages/server/tests/application/assistant/capabilities/execution/assistant-capability-loop.test.ts)
- [packages/server/tests/application/assistant/capabilities/execution/assistant-translation-target.test.ts](../../../packages/server/tests/application/assistant/capabilities/execution/assistant-translation-target.test.ts)
- [packages/server/tests/application/assistant/capabilities/catalog/editorial-capability-catalog.test.ts](../../../packages/server/tests/application/assistant/capabilities/catalog/editorial-capability-catalog.test.ts)
- [packages/server/tests/application/assistant/capabilities/definitions/editorial-capability-schemas.test.ts](../../../packages/server/tests/application/assistant/capabilities/definitions/editorial-capability-schemas.test.ts)
- [packages/server/tests/application/assistant/requests/preparation/assistant-request-preparer.test.ts](../../../packages/server/tests/application/assistant/requests/preparation/assistant-request-preparer.test.ts)

### Server Editorial domain and result policies (16 suites)

Keep bounded selection neighbors and UTF-16 offsets, prompt/Skill guidance order, protected body/title rules, translation token identity, typography mechanics/scope, Fact evidence identity and Result/service failure safeguards. Equal safe failures do not replace no-write or recovery-payload identity checks.

- [packages/server/tests/application/articles/results/article-operation-result.test.ts](../../../packages/server/tests/application/articles/results/article-operation-result.test.ts)
- [packages/server/tests/application/create-editorial-capability-streamer.test.ts](../../../packages/server/tests/application/create-editorial-capability-streamer.test.ts)
- [packages/server/tests/application/editorial/prompts/alternative-style-guidance.test.ts](../../../packages/server/tests/application/editorial/prompts/alternative-style-guidance.test.ts)
- [packages/server/tests/application/editorial/prompts/editor-note-guidance.test.ts](../../../packages/server/tests/application/editorial/prompts/editor-note-guidance.test.ts)
- [packages/server/tests/application/editorial/streaming/editorial-failure-mapping.test.ts](../../../packages/server/tests/application/editorial/streaming/editorial-failure-mapping.test.ts)
- [packages/server/tests/application/editorial/fact-checking/fact-check-persistence.test.ts](../../../packages/server/tests/application/editorial/fact-checking/fact-check-persistence.test.ts)
- [packages/server/tests/application/editorial/proposals/proposal-result-policy.test.ts](../../../packages/server/tests/application/editorial/proposals/proposal-result-policy.test.ts)
- [packages/server/tests/application/editorial/proposals/services/proposal-summary-service.test.ts](../../../packages/server/tests/application/editorial/proposals/services/proposal-summary-service.test.ts)
- [packages/server/tests/application/editorial/prompts/selection-context.test.ts](../../../packages/server/tests/application/editorial/prompts/selection-context.test.ts)
- [packages/server/tests/application/editorial/style/services/style-corpus-service.test.ts](../../../packages/server/tests/application/editorial/style/services/style-corpus-service.test.ts)
- [packages/server/tests/application/editorial/style/typography/typography-language.test.ts](../../../packages/server/tests/application/editorial/style/typography/typography-language.test.ts)
- [packages/server/tests/application/editorial/style/typography/typography-review-scope.test.ts](../../../packages/server/tests/application/editorial/style/typography/typography-review-scope.test.ts)
- [packages/server/tests/application/editorial/style/typography/typography-review.test.ts](../../../packages/server/tests/application/editorial/style/typography/typography-review.test.ts)
- [packages/server/tests/application/editorial/translation/translation.test.ts](../../../packages/server/tests/application/editorial/translation/translation.test.ts)
- [packages/server/tests/application/editorial/prompts/workflow-prompt.test.ts](../../../packages/server/tests/application/editorial/prompts/workflow-prompt.test.ts)
- [packages/server/tests/application/errors/application-result.test.ts](../../../packages/server/tests/application/errors/application-result.test.ts)

### Server Settings and usage contracts (5 suites)

Keep tolerant legacy reads versus strict writes, per-connection model routing and policy overrides, connection persistence precedence and safe errors, locale registry support and concurrent operation telemetry identity. Distinct provider or consent paths remain independent.

- [packages/server/tests/application/settings/connections/services/ai-connection-service.test.ts](../../../packages/server/tests/application/settings/connections/services/ai-connection-service.test.ts)
- [packages/server/tests/application/settings/application-settings-locales.test.ts](../../../packages/server/tests/application/settings/application-settings-locales.test.ts)
- [packages/server/tests/application/settings/services/application-settings-service.test.ts](../../../packages/server/tests/application/settings/services/application-settings-service.test.ts)
- [packages/server/tests/application/telemetry/ai-operation-context.test.ts](../../../packages/server/tests/application/telemetry/ai-operation-context.test.ts)
- [packages/server/tests/application/telemetry/model-usage.test.ts](../../../packages/server/tests/application/telemetry/model-usage.test.ts)

### Server instruction and Editorial SDK owners (18 suites)

Keep actual rendered effective instructions, asset substitution/hash/error safety, provider protocol/model discovery, safe error classification, supporting output truncation/validation and Fact extraction/research/matching/evaluation. Golden inputs, SDK wiring and sourced persistence detect different regressions.

- [packages/server/tests/infrastructure/editorial/adapters/assistant-integration/ai-sdk-assistant-conversation.test.ts](../../../packages/server/tests/infrastructure/editorial/adapters/assistant-integration/ai-sdk-assistant-conversation.test.ts)
- [packages/server/tests/infrastructure/editorial/adapters/assistant-integration/ai-sdk-assistant-executor.test.ts](../../../packages/server/tests/infrastructure/editorial/adapters/assistant-integration/ai-sdk-assistant-executor.test.ts)
- [packages/server/tests/infrastructure/model-execution/diagnostics/ai-stage-diagnostics.test.ts](../../../packages/server/tests/infrastructure/model-execution/diagnostics/ai-stage-diagnostics.test.ts)
- [packages/server/tests/infrastructure/model-execution/recovery/editorial-provider-error.test.ts](../../../packages/server/tests/infrastructure/model-execution/recovery/editorial-provider-error.test.ts)
- [packages/server/tests/infrastructure/editorial/adapters/providers/provider-model.test.ts](../../../packages/server/tests/infrastructure/editorial/adapters/providers/provider-model.test.ts)
- [packages/server/tests/infrastructure/editorial/adapters/assistant-integration/selection-context-routing.test.ts](../../../packages/server/tests/infrastructure/editorial/adapters/assistant-integration/selection-context-routing.test.ts)
- [packages/server/tests/infrastructure/editorial/adapters/metadata/supporting-editorial-adapters.test.ts](../../../packages/server/tests/infrastructure/editorial/adapters/metadata/supporting-editorial-adapters.test.ts)
- [packages/server/tests/infrastructure/editorial/adapters/fact-checking/timed-fact-check-provider.test.ts](../../../packages/server/tests/infrastructure/editorial/adapters/fact-checking/timed-fact-check-provider.test.ts)
- [packages/server/tests/infrastructure/editorial/effective-model-call-fixtures.test.ts](../../../packages/server/tests/infrastructure/editorial/effective-model-call-fixtures.test.ts)
- [packages/server/tests/infrastructure/editorial/engines/ai-sdk-editorial-engine.test.ts](../../../packages/server/tests/infrastructure/editorial/engines/ai-sdk-editorial-engine.test.ts)
- [packages/server/tests/infrastructure/editorial/engines/configured-editorial-engine-resolver.test.ts](../../../packages/server/tests/infrastructure/editorial/engines/configured-editorial-engine-resolver.test.ts)
- [packages/server/tests/infrastructure/editorial/adapters/fact-checking/fact-check-schemas.test.ts](../../../packages/server/tests/infrastructure/editorial/adapters/fact-checking/fact-check-schemas.test.ts)
- [packages/server/tests/infrastructure/editorial/policies/editorial-model-capability-policy.test.ts](../../../packages/server/tests/infrastructure/editorial/policies/editorial-model-capability-policy.test.ts)
- [packages/server/tests/infrastructure/editorial/services/ai-connection-model-discovery-service.test.ts](../../../packages/server/tests/infrastructure/editorial/services/ai-connection-model-discovery-service.test.ts)
- [packages/server/tests/infrastructure/editorial/workflows/fact-check-workflow.test.ts](../../../packages/server/tests/infrastructure/editorial/workflows/fact-check-workflow.test.ts)
- [packages/server/tests/infrastructure/editorial/workflows/fact-claim-matching.test.ts](../../../packages/server/tests/infrastructure/editorial/workflows/fact-claim-matching.test.ts)
- [packages/server/tests/infrastructure/instructions/assistant-instruction-source.test.ts](../../../packages/server/tests/infrastructure/instructions/assistant-instruction-source.test.ts)
- [packages/server/tests/infrastructure/instructions/create-editorial-messages.test.ts](../../../packages/server/tests/infrastructure/instructions/create-editorial-messages.test.ts)

### Server HTTP and IPC integration (30 suites)

Keep HTTP validation/streaming, finite IPC serialization and equivalent safe error mapping, generated-artifact completion, cancellation/interruption, failed persistence ordering, explicit authority and late Revision changes. The transport and persisted-effects boundaries remain distinct from domain units.

- [packages/server/tests/infrastructure/electron/electron-ipc-application-adapter.test.ts](../../../packages/server/tests/infrastructure/electron/electron-ipc-application-adapter.test.ts)
- [packages/server/tests/infrastructure/electron/electron-ipc-stream-errors.test.ts](../../../packages/server/tests/infrastructure/electron/electron-ipc-stream-errors.test.ts)
- [packages/server/tests/presentation/editorial-integration/writing/editorial-integration.alternatives.test.ts](../../../packages/server/tests/presentation/editorial-integration/writing/editorial-integration.alternatives.test.ts)
- [packages/server/tests/presentation/editorial-integration/assistant/editorial-integration.assistant-authorization.test.ts](../../../packages/server/tests/presentation/editorial-integration/assistant/editorial-integration.assistant-authorization.test.ts)
- [packages/server/tests/presentation/editorial-integration/assistant/editorial-integration.assistant-proposals.test.ts](../../../packages/server/tests/presentation/editorial-integration/assistant/editorial-integration.assistant-proposals.test.ts)
- [packages/server/tests/presentation/editorial-integration/assistant/editorial-integration.assistant-skills.test.ts](../../../packages/server/tests/presentation/editorial-integration/assistant/editorial-integration.assistant-skills.test.ts)
- [packages/server/tests/presentation/editorial-integration/assistant/editorial-integration.assistant-stability.test.ts](../../../packages/server/tests/presentation/editorial-integration/assistant/editorial-integration.assistant-stability.test.ts)
- [packages/server/tests/presentation/editorial-integration/assistant/editorial-integration.assistant.test.ts](../../../packages/server/tests/presentation/editorial-integration/assistant/editorial-integration.assistant.test.ts)
- [packages/server/tests/presentation/editorial-integration/writing/editorial-integration.concise-rewrite.test.ts](../../../packages/server/tests/presentation/editorial-integration/writing/editorial-integration.concise-rewrite.test.ts)
- [packages/server/tests/presentation/editorial-integration/review/editorial-integration.corrections.test.ts](../../../packages/server/tests/presentation/editorial-integration/review/editorial-integration.corrections.test.ts)
- [packages/server/tests/presentation/editorial-integration/review/editorial-integration.editor-notes.test.ts](../../../packages/server/tests/presentation/editorial-integration/review/editorial-integration.editor-notes.test.ts)
- [packages/server/tests/presentation/editorial-integration/review/editorial-integration.findings.test.ts](../../../packages/server/tests/presentation/editorial-integration/review/editorial-integration.findings.test.ts)
- [packages/server/tests/presentation/editorial-integration/writing/editorial-integration.interruption.test.ts](../../../packages/server/tests/presentation/editorial-integration/writing/editorial-integration.interruption.test.ts)
- [packages/server/tests/presentation/editorial-integration/writing/editorial-integration.proposal-body.test.ts](../../../packages/server/tests/presentation/editorial-integration/writing/editorial-integration.proposal-body.test.ts)
- [packages/server/tests/presentation/editorial-integration/writing/editorial-integration.requests.test.ts](../../../packages/server/tests/presentation/editorial-integration/writing/editorial-integration.requests.test.ts)
- [packages/server/tests/presentation/editorial-integration/writing/editorial-integration.selection-context.test.ts](../../../packages/server/tests/presentation/editorial-integration/writing/editorial-integration.selection-context.test.ts)
- [packages/server/tests/presentation/editorial-integration/assistant/editorial-integration.skill-contract.test.ts](../../../packages/server/tests/presentation/editorial-integration/assistant/editorial-integration.skill-contract.test.ts)
- [packages/server/tests/presentation/editorial-integration/writing/editorial-integration.style-translation.test.ts](../../../packages/server/tests/presentation/editorial-integration/writing/editorial-integration.style-translation.test.ts)
- [packages/server/tests/presentation/editorial-integration/writing/editorial-integration.technical-terminology.test.ts](../../../packages/server/tests/presentation/editorial-integration/writing/editorial-integration.technical-terminology.test.ts)
- [packages/server/tests/presentation/editorial-integration/writing/editorial-integration.telemetry.test.ts](../../../packages/server/tests/presentation/editorial-integration/writing/editorial-integration.telemetry.test.ts)
- [packages/server/tests/presentation/editorial-integration/writing/editorial-integration.timeout.test.ts](../../../packages/server/tests/presentation/editorial-integration/writing/editorial-integration.timeout.test.ts)
- [packages/server/tests/presentation/editorial-integration/review/editorial-integration.typography-languages.test.ts](../../../packages/server/tests/presentation/editorial-integration/review/editorial-integration.typography-languages.test.ts)
- [packages/server/tests/presentation/editorial-integration/review/editorial-integration.typography.test.ts](../../../packages/server/tests/presentation/editorial-integration/review/editorial-integration.typography.test.ts)
- [packages/server/tests/presentation/http/http-router.test.ts](../../../packages/server/tests/presentation/http/http-router.test.ts)
- [packages/server/tests/presentation/articles/proposal-edits.test.ts](../../../packages/server/tests/presentation/articles/proposal-edits.test.ts)
- [packages/server/tests/presentation/settings/server.ai-connections.test.ts](../../../packages/server/tests/presentation/settings/server.ai-connections.test.ts)
- [packages/server/tests/presentation/articles/server.article-and-publishing.test.ts](../../../packages/server/tests/presentation/articles/server.article-and-publishing.test.ts)
- [packages/server/tests/presentation/settings/server.backup-bundle.test.ts](../../../packages/server/tests/presentation/settings/server.backup-bundle.test.ts)
- [packages/server/tests/presentation/settings/server.general-settings.test.ts](../../../packages/server/tests/presentation/settings/server.general-settings.test.ts)
- [packages/server/tests/presentation/settings/server.skill-recovery.test.ts](../../../packages/server/tests/presentation/settings/server.skill-recovery.test.ts)

### Evaluation harness grading and budget (4 suites)

Keep deliberately corrupted route/writing/context/persistence evidence, production SDK budget/cancellation and simulated retry grading. Harness assertions establish evaluation soundness, not provider quality; type-resolution exclusion of test-support does not make the harness ownerless.

- [packages/ai-evaluation/tests/integration/evaluation-workflows.test.ts](../../../packages/ai-evaluation/tests/integration/evaluation-workflows.test.ts)
- [packages/ai-evaluation/tests/execution/evaluation-budget.test.ts](../../../packages/ai-evaluation/tests/execution/evaluation-budget.test.ts)
- [packages/ai-evaluation/tests/diagnostics/evaluation-diagnostics.test.ts](../../../packages/ai-evaluation/tests/diagnostics/evaluation-diagnostics.test.ts)
- [packages/ai-evaluation/tests/reliability/reliability-evaluation.test.ts](../../../packages/ai-evaluation/tests/reliability/reliability-evaluation.test.ts)

### Renderer HTTP/browser/native clients (3 suites)

Keep HTTP conflict/stream/pre-stream errors, preload fallback/AbortSignal confinement, file chooser cancellation and raw-byte preservation, URL cleanup and safe native-error restoration. Transport adapters protect different wire/process boundaries.

- [packages/web/tests/application/browser-article-files.test.ts](../../../packages/web/tests/application/browser-article-files.test.ts)
- [packages/web/tests/application/client.test.ts](../../../packages/web/tests/application/client.test.ts)
- [packages/web/tests/application/desktop-client.test.ts](../../../packages/web/tests/application/desktop-client.test.ts)

### Renderer key binding and focus infrastructure (6 suites)

Keep non-Latin physical keys, override/registration cleanup, capture interception, native editing fallback, roving focus, inert/result skipping and accessible disabled/loading states. Matching command values do not cover DOM propagation and keyboard activation.

- [packages/web/tests/key-bindings/KeyBindingProvider.test.ts](../../../packages/web/tests/key-bindings/KeyBindingProvider.test.ts)
- [packages/web/tests/key-bindings/KeyBindingProvider.test.tsx](../../../packages/web/tests/key-bindings/KeyBindingProvider.test.tsx)
- [packages/web/tests/key-bindings/dispatcher.test.ts](../../../packages/web/tests/key-bindings/dispatcher.test.ts)
- [packages/web/tests/ui/TranslationLanguagePicker.test.tsx](../../../packages/web/tests/ui/TranslationLanguagePicker.test.tsx)
- [packages/web/tests/ui/focus-area-navigation.test.tsx](../../../packages/web/tests/ui/focus-area-navigation.test.tsx)
- [packages/web/tests/ui/primitives.test.tsx](../../../packages/web/tests/ui/primitives.test.tsx)

### Renderer locale and notifications (6 suites)

Keep complete ICU keys/tags/plurals/provider names and date/time/zone formatting separately from locale-provider enforcement; preserve error-code safety, deduplication/actions, queue/timer behavior and live regions. Different locale/zone and notification lifecycle inputs are intentional.

- [packages/web/tests/i18n/catalog-validation.test.ts](../../../packages/web/tests/i18n/catalog-validation.test.ts)
- [packages/web/tests/i18n/display-language-name.test.ts](../../../packages/web/tests/i18n/display-language-name.test.ts)
- [packages/web/tests/i18n/formatting.test.ts](../../../packages/web/tests/i18n/formatting.test.ts)
- [packages/web/tests/i18n/i18n-enforcement.test.tsx](../../../packages/web/tests/i18n/i18n-enforcement.test.tsx)
- [packages/web/tests/notifications/NotificationProvider.behavior.test.tsx](../../../packages/web/tests/notifications/NotificationProvider.behavior.test.tsx)
- [packages/web/tests/notifications/NotificationProvider.errors.test.tsx](../../../packages/web/tests/notifications/NotificationProvider.errors.test.tsx)

### Renderer Settings and first-run screens (17 suites)

Keep explicit consent and credential handling, connection add/rename/activate/remove, provider/model routing, failed and pending loads, persisted independent preferences and backup interfaces. Settings controls have separate callbacks and native/browser authority; shared switch markup is insufficient for deletion.

- [packages/web/tests/ApplicationScreens.availability.test.tsx](../../../packages/web/tests/ApplicationScreens.availability.test.tsx)
- [packages/web/tests/ApplicationScreens.skill-recovery.test.tsx](../../../packages/web/tests/ApplicationScreens.skill-recovery.test.tsx)
- [packages/web/tests/QuickStartDialog.test.tsx](../../../packages/web/tests/QuickStartDialog.test.tsx)
- [packages/web/tests/settings/ApplicationSettings.ai-connection-management.test.tsx](../../../packages/web/tests/settings/ApplicationSettings.ai-connection-management.test.tsx)
- [packages/web/tests/settings/ApplicationSettings.ai-connections.test.tsx](../../../packages/web/tests/settings/ApplicationSettings.ai-connections.test.tsx)
- [packages/web/tests/settings/ApplicationSettings.ai-models.test.tsx](../../../packages/web/tests/settings/ApplicationSettings.ai-models.test.tsx)
- [packages/web/tests/settings/ApplicationSettings.backups.test.tsx](../../../packages/web/tests/settings/ApplicationSettings.backups.test.tsx)
- [packages/web/tests/settings/ApplicationSettings.general.test.tsx](../../../packages/web/tests/settings/ApplicationSettings.general.test.tsx)
- [packages/web/tests/settings/ApplicationSettings.languages.test.tsx](../../../packages/web/tests/settings/ApplicationSettings.languages.test.tsx)
- [packages/web/tests/settings/ApplicationSettings.model-execution-policy.test.tsx](../../../packages/web/tests/settings/ApplicationSettings.model-execution-policy.test.tsx)
- [packages/web/tests/settings/ApplicationSettings.publishing.test.tsx](../../../packages/web/tests/settings/ApplicationSettings.publishing.test.tsx)
- [packages/web/tests/settings/ApplicationSettings.spelling.test.tsx](../../../packages/web/tests/settings/ApplicationSettings.spelling.test.tsx)
- [packages/web/tests/settings/ApplicationSettings.updates.test.tsx](../../../packages/web/tests/settings/ApplicationSettings.updates.test.tsx)
- [packages/web/tests/settings/recovery/backups/components/AutomaticBackups.test.tsx](../../../packages/web/tests/settings/recovery/backups/components/AutomaticBackups.test.tsx)
- [packages/web/tests/settings/FirstRunUpdatePermission.test.tsx](../../../packages/web/tests/settings/FirstRunUpdatePermission.test.tsx)
- [packages/web/tests/settings/components/SettingsNavigation.test.tsx](../../../packages/web/tests/settings/components/SettingsNavigation.test.tsx)
- [packages/web/tests/settings/recovery/backups/web-backups.bundle.test.ts](../../../packages/web/tests/settings/recovery/backups/web-backups.bundle.test.ts)

### Renderer editor and file codecs (11 suites)

Keep independent OOXML/RTF inputs, archive/inflation/nesting bounds, safe HTML/clipboard handling, worker deadlines, Markdown cache invalidation and exact Unicode selection offsets. Similar round-trip output assertions exercise separate codecs; native/browser transport journeys remain additional boundaries.

- [packages/web/tests/workspace/article-files/article-file-codecs.test.ts](../../../packages/web/tests/workspace/article-files/article-file-codecs.test.ts)
- [packages/web/tests/workspace/article-files/article-file-worker-client.test.ts](../../../packages/web/tests/workspace/article-files/article-file-worker-client.test.ts)
- [packages/web/tests/workspace/editor/context-menu/ArticleEditorContextMenu.test.tsx](../../../packages/web/tests/workspace/editor/context-menu/ArticleEditorContextMenu.test.tsx)
- [packages/web/tests/workspace/editor/selection/capture-assistant-selection.test.ts](../../../packages/web/tests/workspace/editor/selection/capture-assistant-selection.test.ts)
- [packages/web/tests/workspace/editor/plugins/ArticleEditorSpelling.test.tsx](../../../packages/web/tests/workspace/editor/plugins/ArticleEditorSpelling.test.tsx)
- [packages/web/tests/workspace/editor/toolbar/ArticleEditorToolbar.test.tsx](../../../packages/web/tests/workspace/editor/toolbar/ArticleEditorToolbar.test.tsx)
- [packages/web/tests/workspace/editor/notes/EditorNotesDialog.test.tsx](../../../packages/web/tests/workspace/editor/notes/EditorNotesDialog.test.tsx)
- [packages/web/tests/workspace/editor/markdown/article-markdown-exporter.test.ts](../../../packages/web/tests/workspace/editor/markdown/article-markdown-exporter.test.ts)
- [packages/web/tests/workspace/editor/notes/editor-note-range.test.ts](../../../packages/web/tests/workspace/editor/notes/editor-note-range.test.ts)
- [packages/web/tests/workspace/editor/clipboard/paste.test.ts](../../../packages/web/tests/workspace/editor/clipboard/paste.test.ts)
- [packages/web/tests/workspace/editor/clipboard/read-editor-clipboard.test.ts](../../../packages/web/tests/workspace/editor/clipboard/read-editor-clipboard.test.ts)

### Renderer state and Draft lifecycle (16 suites)

Keep checkpoint generations/conflicts, response identity and visibility, attention receipts, independent Article loading, stale metadata and title races, proposal decision/replacement recovery and bounded translation queues. Pure transition hooks and mounted App composition exercise different timing boundaries.

- [packages/web/tests/workspace/drafts/draft-checkpoint-telemetry.test.ts](../../../packages/web/tests/workspace/drafts/draft-checkpoint-telemetry.test.ts)
- [packages/web/tests/workspace/drafts/draft-lifecycle.test.ts](../../../packages/web/tests/workspace/drafts/draft-lifecycle.test.ts)
- [packages/web/tests/workspace/state/articles/attention/article-background-metadata.test.tsx](../../../packages/web/tests/workspace/state/articles/attention/article-background-metadata.test.tsx)
- [packages/web/tests/workspace/state/articles/cache/article-body-loading.test.tsx](../../../packages/web/tests/workspace/state/articles/cache/article-body-loading.test.tsx)
- [packages/web/tests/workspace/state/articles/history/article-revisions-state.test.tsx](../../../packages/web/tests/workspace/state/articles/history/article-revisions-state.test.tsx)
- [packages/web/tests/workspace/state/assistant/streaming/contracts/assistant-activity.test.ts](../../../packages/web/tests/workspace/state/assistant/streaming/contracts/assistant-activity.test.ts)
- [packages/web/tests/workspace/state/assistant/history/assistant-message-history-state.test.tsx](../../../packages/web/tests/workspace/state/assistant/history/assistant-message-history-state.test.tsx)
- [packages/web/tests/workspace/state/assistant/streaming/assistant-streaming.test.ts](../../../packages/web/tests/workspace/state/assistant/streaming/assistant-streaming.test.ts)
- [packages/web/tests/workspace/state/proposals/editorial-proposal-state.test.ts](../../../packages/web/tests/workspace/state/proposals/editorial-proposal-state.test.ts)
- [packages/web/tests/workspace/state/proposals/review/proposal-decision-storage.test.ts](../../../packages/web/tests/workspace/state/proposals/review/proposal-decision-storage.test.ts)
- [packages/web/tests/workspace/state/proposals/review/proposal-edit-state.test.tsx](../../../packages/web/tests/workspace/state/proposals/review/proposal-edit-state.test.tsx)
- [packages/web/tests/workspace/state/proposals/recovery/proposal-recovery.test.ts](../../../packages/web/tests/workspace/state/proposals/recovery/proposal-recovery.test.ts)
- [packages/web/tests/workspace/state/translations/translation-request-batch.test.ts](../../../packages/web/tests/workspace/state/translations/translation-request-batch.test.ts)
- [packages/web/tests/workspace/state/articles/attention/hooks/use-article-attention.test.tsx](../../../packages/web/tests/workspace/state/articles/attention/hooks/use-article-attention.test.tsx)
- [packages/web/tests/workspace/state/assistant/history/hooks/use-response-visibility.test.tsx](../../../packages/web/tests/workspace/state/assistant/history/hooks/use-response-visibility.test.tsx)
- [packages/web/tests/workspace/state/preferences/hooks/useViewPreference.test.tsx](../../../packages/web/tests/workspace/state/preferences/hooks/useViewPreference.test.tsx)

### Renderer review views (13 suites)

Keep cached versus lazy historical export, review decisions/edited text and stale acceptance blocking, same-language result identity versus language freshness, protected spans, incomplete Fact results, scoped typography drafts and visual/keyboard layouts. Each owner receives different authoritative state even when a button becomes disabled.

- [packages/web/tests/workspace/views/fact-check/components/FactCheckView.test.tsx](../../../packages/web/tests/workspace/views/fact-check/components/FactCheckView.test.tsx)
- [packages/web/tests/workspace/views/proposals/components/ProposalChangeDiff.test.tsx](../../../packages/web/tests/workspace/views/proposals/components/ProposalChangeDiff.test.tsx)
- [packages/web/tests/workspace/views/proposals/components/ProposalDecisionMenu.test.tsx](../../../packages/web/tests/workspace/views/proposals/components/ProposalDecisionMenu.test.tsx)
- [packages/web/tests/workspace/views/proposals/components/ProposalReviewView.test.tsx](../../../packages/web/tests/workspace/views/proposals/components/ProposalReviewView.test.tsx)
- [packages/web/tests/workspace/views/history/components/RevisionHistoryView.test.tsx](../../../packages/web/tests/workspace/views/history/components/RevisionHistoryView.test.tsx)
- [packages/web/tests/workspace/views/typography/components/ScopedTypographyPanel.test.tsx](../../../packages/web/tests/workspace/views/typography/components/ScopedTypographyPanel.test.tsx)
- [packages/web/tests/workspace/views/style-profile/components/StyleProfileView.test.tsx](../../../packages/web/tests/workspace/views/style-profile/components/StyleProfileView.test.tsx)
- [packages/web/tests/workspace/views/translations/components/TranslationBody.test.tsx](../../../packages/web/tests/workspace/views/translations/components/TranslationBody.test.tsx)
- [packages/web/tests/workspace/views/TranslationsView.freshness.test.tsx](../../../packages/web/tests/workspace/views/TranslationsView.freshness.test.tsx)
- [packages/web/tests/workspace/views/TranslationsView.results.test.tsx](../../../packages/web/tests/workspace/views/TranslationsView.results.test.tsx)
- [packages/web/tests/workspace/views/translations/components/TranslationsView.test.tsx](../../../packages/web/tests/workspace/views/translations/components/TranslationsView.test.tsx)
- [packages/web/tests/workspace/views/typography/components/TypographyRulesBlock.test.tsx](../../../packages/web/tests/workspace/views/typography/components/TypographyRulesBlock.test.tsx)
- [packages/web/tests/workspace/views/proposals/contracts/proposal-review-presentation.test.ts](../../../packages/web/tests/workspace/views/proposals/contracts/proposal-review-presentation.test.ts)

### Renderer workspace composition and components (32 suites)

Keep mounted Author navigation/persistence and component keyboard/focus behavior, concurrent request isolation, Author approval, selection/composer state, safe alternatives, Library/rail actions and responsive restoration. Component callback tests and App recovery journeys are not interchangeable.

- [packages/web/tests/workspace/EditorialWorkspace.alternatives.test.tsx](../../../packages/web/tests/workspace/EditorialWorkspace.alternatives.test.tsx)
- [packages/web/tests/workspace/EditorialWorkspace.article-controls.test.tsx](../../../packages/web/tests/workspace/EditorialWorkspace.article-controls.test.tsx)
- [packages/web/tests/workspace/EditorialWorkspace.article-files.test.tsx](../../../packages/web/tests/workspace/EditorialWorkspace.article-files.test.tsx)
- [packages/web/tests/workspace/EditorialWorkspace.assistant-checkpoints.test.tsx](../../../packages/web/tests/workspace/EditorialWorkspace.assistant-checkpoints.test.tsx)
- [packages/web/tests/workspace/EditorialWorkspace.assistant-composer.test.tsx](../../../packages/web/tests/workspace/EditorialWorkspace.assistant-composer.test.tsx)
- [packages/web/tests/workspace/EditorialWorkspace.assistant-proposals.test.tsx](../../../packages/web/tests/workspace/EditorialWorkspace.assistant-proposals.test.tsx)
- [packages/web/tests/workspace/EditorialWorkspace.assistant-requests.test.tsx](../../../packages/web/tests/workspace/EditorialWorkspace.assistant-requests.test.tsx)
- [packages/web/tests/workspace/EditorialWorkspace.assistant-selection.test.tsx](../../../packages/web/tests/workspace/EditorialWorkspace.assistant-selection.test.tsx)
- [packages/web/tests/workspace/EditorialWorkspace.creation.test.tsx](../../../packages/web/tests/workspace/EditorialWorkspace.creation.test.tsx)
- [packages/web/tests/workspace/EditorialWorkspace.fresh-translation.test.tsx](../../../packages/web/tests/workspace/EditorialWorkspace.fresh-translation.test.tsx)
- [packages/web/tests/workspace/EditorialWorkspace.inline-alternatives.test.tsx](../../../packages/web/tests/workspace/EditorialWorkspace.inline-alternatives.test.tsx)
- [packages/web/tests/workspace/EditorialWorkspace.layout.test.tsx](../../../packages/web/tests/workspace/EditorialWorkspace.layout.test.tsx)
- [packages/web/tests/workspace/EditorialWorkspace.persistence.test.tsx](../../../packages/web/tests/workspace/EditorialWorkspace.persistence.test.tsx)
- [packages/web/tests/workspace/EditorialWorkspace.proposal-edits.test.tsx](../../../packages/web/tests/workspace/EditorialWorkspace.proposal-edits.test.tsx)
- [packages/web/tests/workspace/EditorialWorkspace.settings.test.tsx](../../../packages/web/tests/workspace/EditorialWorkspace.settings.test.tsx)
- [packages/web/tests/workspace/EditorialWorkspace.typography.test.tsx](../../../packages/web/tests/workspace/EditorialWorkspace.typography.test.tsx)
- [packages/web/tests/workspace/components/article-status/ArticleHeader.test.tsx](../../../packages/web/tests/workspace/components/article-status/ArticleHeader.test.tsx)
- [packages/web/tests/workspace/components/library/ArticleLibraryPanel.test.tsx](../../../packages/web/tests/workspace/components/library/ArticleLibraryPanel.test.tsx)
- [packages/web/tests/workspace/components/ArticleLibraryRail.test.tsx](../../../packages/web/tests/workspace/components/ArticleLibraryRail.test.tsx)
- [packages/web/tests/workspace/components/article-status/ArticleStatusBar.test.tsx](../../../packages/web/tests/workspace/components/article-status/ArticleStatusBar.test.tsx)
- [packages/web/tests/workspace/components/ArticleWorkspace.badges.test.ts](../../../packages/web/tests/workspace/components/ArticleWorkspace.badges.test.ts)
- [packages/web/tests/workspace/components/EditorialAssistantPanel.availability.test.tsx](../../../packages/web/tests/workspace/components/EditorialAssistantPanel.availability.test.tsx)
- [packages/web/tests/workspace/components/article-status/LanguageStatusControl.test.tsx](../../../packages/web/tests/workspace/components/article-status/LanguageStatusControl.test.tsx)
- [packages/web/tests/workspace/components/recovery/RestoreRevisionDialog.test.tsx](../../../packages/web/tests/workspace/components/recovery/RestoreRevisionDialog.test.tsx)
- [packages/web/tests/workspace/components/application/TelemetryInvitation.test.tsx](../../../packages/web/tests/workspace/components/application/TelemetryInvitation.test.tsx)
- [packages/web/tests/workspace/components/WorkspaceShell.test.tsx](../../../packages/web/tests/workspace/components/WorkspaceShell.test.tsx)
- [packages/web/tests/workspace/components/WorkspaceTabBar.test.tsx](../../../packages/web/tests/workspace/components/WorkspaceTabBar.test.tsx)
- [packages/web/tests/workspace/components/assistant/messages/AssistantCheckpointDialog.test.tsx](../../../packages/web/tests/workspace/components/assistant/messages/AssistantCheckpointDialog.test.tsx)
- [packages/web/tests/workspace/components/assistant/timeline/AssistantTimeline.test.tsx](../../../packages/web/tests/workspace/components/assistant/timeline/AssistantTimeline.test.tsx)
- [packages/web/tests/workspace/components/assistant/timeline/AssistantTimelineMessage.test.tsx](../../../packages/web/tests/workspace/components/assistant/timeline/AssistantTimelineMessage.test.tsx)
- [packages/web/tests/workspace/components/assistant/composer/hooks/use-assistant-composer.test.tsx](../../../packages/web/tests/workspace/components/assistant/composer/hooks/use-assistant-composer.test.tsx)
- [packages/web/tests/workspace/telemetry.test.ts](../../../packages/web/tests/workspace/telemetry.test.ts)
