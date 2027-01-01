# Production policy limit ownership

This audit preserves existing behavior while making business limits reviewable at their domain owners. Authors receive the same results and input allowances. Named limits reduce drift between generation, validation and UI checks; they are code policy, not new runtime settings.

## Coverage and decisions

Searched production TypeScript/TSX across all packages for schema `.min`, `.max`, `.length`, truncation (`slice`, `substring`, `substr`), length/size/count comparisons and numeric limit/budget properties. Reviewed model callers, shared contracts, server validation and renderer consumers. Evaluation tooling was inspected separately from shipped production. This is a source audit, not a proof that every number is a business policy.

The same bound/truncation search covered package production JavaScript/JSX/MJS and public-site JavaScript/MJS; it found no additional analogous bounds. Site build/localization tooling is not a model or application validation owner.

| Finding | Owner and decision |
| --- | --- |
| Proposal summaries: 240 output code units; 6,000 input code units on each side of each change; 50 requested changes | `application/editorial/proposals/proposal-summary-limits.ts`; schema, input truncation and request validator use one policy. Joining lines still happens before independent truncation. |
| Article titles: duplicate 12,000-code-point context caps in service and adapter; 120-code-unit model title cap; 120-code-point application title check; three alternatives and 2,000-code-unit passage suggestions | `application/editorial/metadata/article-title-limits.ts`; matching context caps share a field. Different counting units keep separate output fields. Existing context eligibility thresholds also belong here. |
| Revision descriptions: 120-code-unit output and 12,000-code-unit changed excerpt | `application/editorial/metadata/revision-description-limits.ts`; independent of the equally numbered title policy. Sentence-boundary truncation is unchanged. |
| Fact Check: 12 new claims plus previous Findings, five sources, three native searches | `application/editorial/fact-checking/fact-check-limits.ts`; both provider adapters share the claim allowance. The separate selectable-claim text bound stays named at its Assistant owner. |
| Assistant conversation | `application/assistant/agent/assistant-conversation-limits.ts`; last 12 messages across upstream capability reads, verifier history and model prompt construction. Six tool steps share one bound between SDK stopping and exhaustion checks. The three-argument intent-result bound remains a separate field. These values do not share unrelated Fact Check or alternatives policies. |
| Model output ceiling and reservation fallback | `application/model-execution/policies/model-output-limits.ts`; 8,192 tokens. The existing 8,192-byte diagnostic response cap remains a distinct policy. |
| Skill authoring and package loading/recovery | `application/skills/contracts/skill-authoring-limits.ts`; schema/ID grammar and metadata validation use domain bounds. Markdown code units and package UTF-8 bytes remain separate 96-KiB-valued fields. Existing named instruction/reference/journal limits stay at their owners. |
| Editor Note anchors and validation | `shared/articles/notes/editor-notes.ts`; creation and validation share the 64-code-unit context cap. Note IDs, text, quotes and previews have distinct named bounds. |
| Typography shared validation and UI | `shared/style/contracts/typography-limits.ts`; the editor and validator share rule capacity. Disabled IDs, punctuation length and language count remain separate policies despite some equal values. |
| Desktop Spelling shared validation and UI | `shared/application/desktop/contracts/desktop-spelling-limits.ts`; batch size, word code units and input bytes are shared. Personal-word code points remain distinct. UI validation still measures raw input bytes while transport validation measures joined words; no normalization change is introduced. |
| Model execution connection validation | Existing `modelExecutionPolicyLimits` owns connection ID length and server override capacity. Existing timeout/retry policies were reused, not recreated. Shared normalization and server rejection retain their existing different responsibilities. |

## Deliberate exceptions and remaining limits

Required-value checks such as `.min(1)`, slice start zero, empty-array checks, indexes, unit conversions, binary-format widths and fixed hash lengths are structural literals. `expectedHash` retains its SHA-256 hexadecimal width in direct schemas and unions. They are not Author policy knobs.

Layout dimensions, progress percentages, relative-time conversions, notification timing and display-only ellipsis previews remain presentation/implementation details. For example, a 6,000-ms notification duration does not share Proposal excerpt policy. The Style Corpus 180/177 preview and Assistant 20-character label were inspected and left as local display formatting.

Style Profile confidence-tier thresholds remain local scoring-algorithm decisions. In particular, a 12,000-character corpus-confidence threshold is unrelated to either title context or Revision excerpt allowances and was not merged with them.

Existing named context, selection, retry, file-byte and telemetry limits remain authoritative. Transport/upload/bundle resource-defense ceilings, parser nesting/ZIP-format constants, IPC spelling grammar, renderer paste fallbacks and diagnostic traversal bounds were not merged with model/content policy. Their units and threat boundaries differ. Evaluation harness budgets are development-only and remain outside shipped policy ownership. Changing their values, tightening mismatched existing validators, or introducing configuration would require separate behavior scope.

No confirmed behavior regression or unresolved implementation finding remains in this change. This audit does not certify every protocol or resource-defense ceiling as a centralized business policy.

## ESLint enforcement

`project-style/no-inline-policy-limits` is enabled in the normal root ESLint configuration for editorial adapters, the Assistant infrastructure folder, capability execution, Proposal services, model budget infrastructure, Skill package parsing/loading/recovery, model-execution settings normalization and the audited shared/UI validation consumers. Related callers use folder patterns; isolated policy consumers retain precise file patterns. This includes Proposal request validation and both shared/server connection validation. The exact patterns live in `eslint.config.mjs`; new callers must be added when they introduce comparable policy boundaries.

The rule catches inline numeric bounds above one in `.min()`, `.max()` and `.length()`, truncation arguments, `.length`/`.size` comparisons, `conversationHistory` limit arguments, `isStepCount` bounds and selected model budget properties (`maxOutputTokens`, `maxUses`, `maxInputBytes`). History article IDs are not treated as bounds. It recognizes numeric expressions, conditional branches, negative history windows, computed method names and TypeScript assertions. Slice start positions, `Math.min`/`Math.max`, zero/one structural values and fixed `expectedHash` widths remain allowed. Named policy declarations belong at their domain owner outside caller enforcement scope.

This targeted AST check has no autofix or suppression options. It does not infer semantic ownership, follow imported values or arbitrary helper calls, evaluate dynamic method names, police every numeric parameter, or infer a policy encoded in a regex/protocol string. A named variable alone does not prove good ownership; reviewers still assess meaning and units. These limits avoid a repository-wide magic-number ban and implementation churn.

RuleTester covers allowed policies/structural literals and forbidden inline bounds. A real-config test reproduces both original `.max(240)` and `.slice(0, 6000)` failures at the production file path. Adapter tests cover actual SDK acceptance/rejection at 240/241 code units, empty summaries, line joining, Unicode code-unit behavior and independent budgets across both sides and multiple changes. Existing effective SDK fixtures protect unchanged model request content and schema values.

Real-config mutation tests also revert each actual upstream history consumer, both tool-step consumers, Proposal request count validation and shared/server connection validation to literals. These tests assert both clean production code and the exact number of rejected reverted bounds, protecting policy reuse and lint scope together.
