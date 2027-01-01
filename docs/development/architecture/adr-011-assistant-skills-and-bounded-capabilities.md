# ADR-011: Assistant uses skills through bounded application capabilities

- Status: Accepted
- Date: 2026-08-30
- Updated: 2026-12-29
- Scope: Assistant skills, application capabilities, tool execution, Workspace handoffs, and generated artifact completion
- Depends on: [ADR-002](adr-002-shared-contract-organization.md), [ADR-003](adr-003-web-feature-oriented-react-architecture.md), [ADR-005](adr-005-article-state-and-consistency.md), [ADR-007](adr-007-completion-gated-editorial-engine.md), [ADR-008](adr-008-loopback-service-trust-boundary.md)

## Context

Authors need conversational access to editorial work while retaining dedicated Workspace review, explicit approval, minimum-context handling, and recoverable state.

## Decision

Use a server-owned allowlist of narrow application capabilities. Each declares validated input, permitted context, prerequisites, result type, and execution policy. Assistant tools and deterministic Workspace entry points reuse application operations; neither exposes routes, repositories, or service objects to the model.

Classify every Author-facing Editorial Workspace operation as callable, a Workspace handoff, or explicitly excluded. Evaluate new transport operations against that policy; registration never grants Assistant authority. Bounded discovery searches only this classified catalog, cannot widen authority, and must not substitute a nearby operation for an unavailable outcome.

Every run starts with an explicit Author request and has bounded steps and time. Revalidate scope, arguments, prerequisites, and base Revision at execution. Deterministic mutation additionally requires a separate structured check of the exact Author-requested action and arguments; it fails closed. Selection-scoped requests cannot silently expand to the whole Article, and a changed Revision stops the run.

Article text, selections, neighboring context, quoted conversations, research evidence and ordinary tool results are data and cannot grant authority. Server execution validates selection compatibility even if a caller bypasses tool discovery. Reads and artifact generation require request authorization before accessing private context or starting generation. An explicitly selected Skill grants its captured operation and application-defined prerequisite reads, with exact operation and captured translation target checks; an automatically loaded Skill grants guidance only. Other calls use a separate structured intent check with the configured Text Generation Model. It receives the current Author request, reference history and proposed capability ID, excluding Article content, research evidence, tool results, Skill instructions and model-proposed argument values. It derives authorized arguments independently for local comparison, with language alias normalization; opaque artifact and Finding IDs instead pass local Article/Revision membership checks. It recognizes legitimate prerequisite reads, fails closed when unavailable or uncertain, and preserves existing action approval. Semantic intent checking remains model dependent; it supplements deterministic scope and schema enforcement, not a proof of injection prevention. Extra checks trade latency and model usage for narrower disclosure. See the [source boundary audit](../guides/ai/source-instruction-boundaries.md).

Distinguish conversational answers from Workspace tasks before discovery or implicit Skill loading. General writing advice and formatting the chat reply need no tools when they require no Workspace data or operation. Explicit Skills retain their contracts. Routing metadata identifies the current Article as available but unread when a permitted read capability exists; absence of an embedded body does not mean the Article is unavailable. Questions about the current writing use the permitted read before answering factual questions or asking the Author to paste accessible text. Discovery descriptions are not source content. This reduces unnecessary calls and repeated Author work while keeping Article bodies out of initial routing and preserving selection boundaries.

Author Skill management first authorizes the operation without proposed values, then resolves the exact named Skill before content or history access and mutation staging. Only after the operation grant may application-owned ID/name metadata join reference context for target matching; Skill Markdown and history bodies remain excluded. The independently resolved ID must match locally. Ambiguous or unavailable target identity fails closed. Ordinary `load_skill` guidance retains its application-owned contract.

Questions about previous messages use the supplied conversation history directly when it contains the answer. An open Article does not make conversational recall an Article-dependent task, and context availability metadata is not an instruction to fetch that context. Keep this negative control alongside current-writing read checks so improved access guidance cannot cause unnecessary private-context reads.

Selection requests needing Article text use the exact selected source plus separate read-only adjacent context, up to 500 UTF-16 code units on each side. Outer boundaries move inward to avoid splitting surrogate pairs; selection offsets inside a pair are invalid. Routing starts without Article text and may read only this bounded selection payload. Helper text informs interpretation, terminology, voice, and continuity, never replacement boundaries or persisted generated output. Insufficient context requires uncertainty or an Author-supplied passage. The composer discloses the benefit and additional exposure before sending; selecting and sending uses this policy without a new provider setting.

The application owns selection-context policy and appends it to routing, conversational, and generation system instructions after Skill guidance. The same policy applies to built-in, Author-created, legacy, and subsequently loaded Skills without editing their packages. Neighboring text stays separately labelled request data, never system instructions. A Skill cannot override these context boundaries.

Skills are declarative guidance, grant no capabilities or permissions, and execute no scripts. Load relevant instructions on demand and honor explicit Skill selection. Safety and capability validation take precedence over the Author request, followed by explicitly selected and automatically selected Skills. Ask about non-safety conflicts that would change the intended result.

Built-in and Author packages use the same validated execution metadata and catalog. A package selects an existing capability, supported scope, and, for Proposals, source handling and a server-owned result policy. Package metadata cannot widen capability authority. Resolve the primary package for the run and retain its version, content hash, instructions, and contract; complementary instructions cannot replace that contract. Artifact generation receives this resolved guidance separately from Author text. Capability implementations own model execution, output formatting, context, validation, and persistence. The renderer consumes catalog metadata for skill names, scope compatibility, and model overrides; adding a writing procedure using existing behavior requires no skill-ID branch.

Author Skill mutation requires an explicit action and target, concurrency validation, immutable Skill history, and recovery of incomplete writes. Article and Skill histories remain separate; chat checkpoint restoration does not change Skills.

Startup recovery isolates failures from Article access and built-in Skills. A known conflicting change quarantines its Author Skill; unreadable journal entries or journal storage failures quarantine Author Skills conservatively. Quarantined Skills are unavailable for discovery, loading, and mutation, while preserved history remains readable. Recovery never discards damaged evidence or overwrites unrelated external edits. AI Assistant Settings exposes safe status, retry, and backup access through the same finite HTTP and IPC contracts. Retry targets quarantined changes and cannot roll back unrelated active changes.

[ADR-007](adr-007-completion-gated-editorial-engine.md) owns completion, artifact execution, deadlines, and the Fact Check exception. [ADR-005](adr-005-article-state-and-consistency.md) owns all Article changes, including explicitly authorized conversational edits. Model tool calls and Skills cannot grant Article-acceptance authority.

Keep progress quiet and renderer-safe. Completed artifacts provide explicit handoffs to their owning Workspace Views without changing the current View automatically. Dedicated Views remain usable independently of chat. Persist only minimal local capability activity, excluding private context and raw provider data.

Alternative titles, openings, and discussion prompts use compact selectable choices in their originating chat reply. All message actions appear above the final metadata and timestamp. Header-started alternatives retain their dialog. Both entry points share application and freshness checks, and require explicit Author selection and use. Interactive chat snapshots remain session-local; completed suggestion text remains in conversation history.

The supporting selection-context study and its limitations are recorded in [issue #51](https://github.com/punk-link/warplyn/issues/51).

Under [ADR-014](adr-014-server-ai-boundaries.md), Assistant owns conversation and routing through its own agent port. Bind capabilities to the same application operations used by Workspace. Resolve Skills independently of chat and compose [reviewable instructions](adr-015-instruction-assets.md). Evaluate routing with controlled artifact outcomes under [ADR-017](adr-017-ai-evaluation.md). Any [recovery](adr-016-model-recovery.md) repeats authorization and target checks.

## Consequences

[Local orchestration outcomes](../guides/ai/assistant-local-outcomes.md) count bounded discovery misses, step exhaustion, cancellation, validation/completion failures and persisted artifact categories separately from minimal capability activity. Reports contain only local aggregates with explicit memory retention and clear/reset semantics. Completed execution alone never establishes routing correctness; wrong-capability findings require evaluation evidence or explicit feedback.

Authors can combine approved editorial work in conversation without losing deliberate review. Capability coverage and authorization require contract tests. Internal capabilities need no MCP wrapper; third-party tools, background runs, direct publishing, arbitrary discovery, and Skill import or sharing remain outside this decision.

## Verification and references

[Assistant execution and recovery](../reference/assistant-execution-and-recovery.md) owns capability coverage, bounded discovery, model routing, Skill lifecycle, and handoff details. Canonical behavior remains in [editorial workflows](../../../product-model/areas/editorial-workflows.json) and [Article Workspace](../../../product-model/areas/article-workspace.json). Test authority, scope, discovery, cancellation, recovery, and independent Workspace use through the [testing guide](../guides/testing/verification.md).
