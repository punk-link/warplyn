# ADR-004: Local diagnostics use redacted process streams

- Status: Accepted
- Date: 2026-08-19
- Updated: 2026-12-29
- Scope: `packages/server`

## Context

Local operational diagnostics must help diagnose failures without exposing credentials, private Article content, or provider payloads.

## Decision

Use one failure-isolated diagnostics boundary. Write JSON Lines to stdout for successful startup and stderr for failures, using only stable event context and allowlisted safe metadata.

Exclude raw errors and stacks, request URLs and identifiers, request and model bodies, Article content, and environment-variable values. Diagnostic writer failures must not fail the application. Skladno creates no diagnostic log store or renderer settings control; hosts may retain process streams externally.

Remote telemetry is a separate, finite contract. It never forwards local diagnostic context or process streams. Packaged desktop consent, sender validation, and delivery restrictions are specified in the [runtime privacy and network policy](../reference/runtime-privacy-and-network-policy.md).

For [model recovery](adr-016-model-recovery.md), classify failures inside the adapter. Allowlist stage, failure category, attempt count, elapsed time and terminal outcome individually. Preserve unknown values. Exclude tool arguments, validation excerpts, provider messages, continuation tokens and hashes of private instructions. Use synthetic fixtures for [quality evaluation](adr-017-ai-evaluation.md). This decision adds no collection, storage or export.

## Consequences

Assistant additionally exposes [bounded local outcome aggregates](../guides/ai/assistant-local-outcomes.md) in application-instance memory. Only aggregate reports are readable through finite local HTTP/IPC read and clear operations. Retain at most 256 terminal measurements, with no identifiers or private context. Clear invalidates in-flight measurements; restart and application replacement reset the store. The report never enters SQLite, backups, process streams or remote telemetry. With desktop consent the current run also supplies bounded fields to the existing operation event. Recorder failures cannot change editorial execution. This adds no persistent diagnostic store or renderer Settings control.

Operators can collect local diagnostics through process tooling without another application data store. Restricted metadata limits diagnostic detail in exchange for protecting Author privacy.

## Verification and references

Test redaction, safe metadata, provider-stage records, and writer-failure isolation. The [runtime policy](../reference/runtime-privacy-and-network-policy.md) owns allowed stage fields; the [testing guide](../guides/testing/verification.md) owns check procedures.
