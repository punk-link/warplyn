# ADR-007: AI generation is isolated behind a completion-gated Editorial Engine

- Status: Accepted
- Date: 2026-08-21
- Updated: 2026-12-13
- Scope: AI generation, streaming, provider storage, and generated artifact persistence
- Depends on: [ADR-001](adr-001-three-layer-server-and-electron.md), [ADR-005](adr-005-article-state-and-consistency.md)

## Context

Provider streams may fail, be cancelled, or contain invalid output. Provider mechanics must not weaken Author approval, privacy, or application contracts.

## Decision

Editorial workflows depend on a provider-neutral Editorial Engine. [ADR-014](adr-014-server-ai-boundaries.md) separates Assistant agent execution and supporting model calls from Editorial workflows; the Editorial Engine remains the port for Editorial generation. Applications bound permitted context. Infrastructure adapters own SDK calls, tool encoding, provider options, metadata, error classification and configured model resolution.

All App Model generations run as background work, including titles, Revision descriptions, Proposal summaries, and action-intent checks. Authors can keep editing and navigating while generation runs. Save, acceptance, restoration, and their resulting navigation must complete after the required local persistence without waiting for supporting generated metadata. Show an appropriate local fallback or pending state, then expose validated output when available.

Background execution preserves completion and authorization gates. A dependent action, such as a mutation requiring an action-intent check, remains pending until its prerequisite succeeds; unrelated work stays available. Bound generation time, handle failure and cancellation, and discard results whose target was deleted or whose captured state no longer permits the update. Keep Author edits and immutable Revision records intact. Late failure must not turn an already committed operation into a failure. Define whether interrupted work retains a fallback or resumes after restart for each operation.

Revision promotion commits before supporting generation starts. Saves, Proposal acceptance, Assistant edits, Revision restoration and conversation checkpoint restoration return without waiting for titles or descriptions. Title outcomes are transient application metadata exposed through Article reads and body-free Article summaries. The workspace refreshes pending titles without replacing Draft state. Automatic title updates require the captured Revision still to be current and its title still blank; explicit title or language edits cancel pending title work. Descriptions attach to their captured Revision in separate storage, including when a newer Revision exists. Both generators have a 15-second lifetime; failure or restart retains the local fallback and does not resume the attempt. A later promotion may retry a missing title. Other App Model callers still require review before claiming full compliance.

The explicit typography-only Style review uses a local engine before provider resolution. Mechanical rules operate on conservatively identified prose spans. Full Style review combines these corrections with validated contextual output in one Proposal. Completion retains the captured profile version and rule provenance. Local checking, recovery, and Proposal descriptions make no provider calls.

Typography resolves from the persisted Article language, exact language preferences, and Article overrides, independently of the interface locale. Missing or unconfigured languages never inherit English conventions. Editorial and Assistant preparation capture the effective definitions, language, preset version, sources, and configuration fingerprint once. Bounded capability execution carries that same capture. Only applicable contextual instructions accompany compact style guidance to the provider; other language configurations remain local. Recovery preserves captured evidence, while language or preference changes prompt rerun without reinterpreting the existing Proposal. Preset mechanics and release review follow the [preset guide](../guides/writing/typography-presets.md).

Consume and validate the full stream before completion: required text, finish reason, structured output, and domain validation must succeed. Propagate cancellation and expose only safe domain events and errors. Completion has a local identity independent of provider response IDs.

Generated artifacts become durable only after validated completion. Failed, cancelled, empty, malformed, or incomplete operations persist no generated artifact, with one exception: Assistant Fact Check may retain fully researched and evaluated findings after a time limit, individual claim failure, or failed final reply. Findings remain bound to the unchanged base Revision and are marked incomplete if claims remain. Discard unfinished or failed claims; fail normally if none complete.

All Assistant artifact capabilities share one execution and completion policy. Identical calls reuse one generation; conflicting calls fail before another begins. Required reads and authorized actions precede the artifact. A validated artifact ends orchestration without another model reply, but full-stream and application checks still precede persistence.

The explicit AI operation's deadline covers all required completion validation. Background App Model work has its own bounded lifetime and cannot extend that operation's completion wait. Delivery after committed completion cannot turn success into timeout or cancellation.

Provider response storage is disabled by default where supported. Continuation requires explicit opt-in and matching Article, connection, provider, and model. Local completion identity is never sent to a provider. Raw provider errors, prompts, credentials, Article bodies, and SDK types stay outside application responses and diagnostics.

Apply the completion gate across every attempt under [ADR-016](adr-016-model-recovery.md). Only the application owner can declare success after stream termination, validation and target checks. Preserve existing operation-specific persistence exceptions. A retry cannot extend the deadline, duplicate an artifact or reverse committed success.

## Consequences

Authors can explicitly regenerate an Article title from the Library context menu using its current saved Revision. The existing title remains during generation and on failure. Completion requires the captured title and Revision still to match, and explicit title or language edits cancel pending work. This metadata action does not append a Revision.

Providers can change without changing application behavior. Completion checks add adapter work, while partial streams remain temporary presentation state and scoped continuation protects private context.

## Verification and references

Test completion, cancellation, invalid streams, safe errors, scoped continuation, and the Fact Check exception. [Assistant execution and recovery](../reference/assistant-execution-and-recovery.md) owns model routing and continuation eligibility. [ADR-005](adr-005-article-state-and-consistency.md) owns Article changes; use the [testing guide](../guides/testing/verification.md).


Translation uses compact Style Profile rules, learned traits, and Article rules without corpus samples. Current translation instructions override Article rules, then global rules, then learned traits. Low-confidence traits are tentative. Language-specific guidance applies only to the target language, including vocabulary, complexity, tone, proficiency, and typography. Translation remains available without a profile.

