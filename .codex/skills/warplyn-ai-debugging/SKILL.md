---
name: warplyn-ai-debugging
description: Diagnose slow, failed or recurring Warplyn Assistant and Editorial operations across providers, completion and Electron transport.
---

# Warplyn AI debugging

## Locate the failure

Read [ADR-004](../../../docs/development/architecture/adr-004-local-diagnostics.md) before collecting evidence, [ADR-007](../../../docs/development/architecture/adr-007-completion-gated-editorial-engine.md) for completion, [ADR-014](../../../docs/development/architecture/adr-014-server-ai-boundaries.md) for feature ownership, and [ADR-016](../../../docs/development/architecture/adr-016-model-recovery.md) for model deadlines and retries. Process streams may be ephemeral. Record only necessary timings, status and allowlisted codes. Exclude settings, secrets, payloads, Article text and raw errors.

Match the reported time to the attempt and verify the running Electron build. `editorial_provider_failed` covers provider rejection and invalid output. Separate the Assistant request deadline from per-call model deadlines and network timeouts. Trace the request from its presentation entry through the application owner, infrastructure adapter and model execution, then back through completion and presentation mapping.

- `packages/server/src/application/assistant/` — request preparation, capabilities, deadlines, completion and recovery. `packages/server/src/infrastructure/assistant/` owns AI SDK agent execution and tool streams.
- `packages/server/src/application/editorial/` — writing requests, validation and artifact completion. `packages/server/src/infrastructure/editorial/` owns engines, provider adapters, Fact Check workflows and schemas. Trace Fact Check through extraction, matching or reuse, research, evaluation and final reply.
- `packages/server/src/application/model-execution/` — provider-neutral ports, budgets and failure contracts. `packages/server/src/infrastructure/model-execution/` owns SDK executors, request preparation, provider-call recovery and failure classification.
- `packages/server/src/application/skills/` and `packages/server/src/infrastructure/skills/` — Skill contracts and recovery versus file sources, revisions and journals. `packages/server/src/infrastructure/instructions/` loads prompt assets.
- `packages/server/src/presentation/` and `packages/server/src/infrastructure/electron/`, `packages/electron/src/presentation/preload-bridge.ts` and `packages/web/src/application/desktop-client.ts` — compare HTTP/IPC stream and error mapping with displayed client errors. Test the isolated bridge separately from HTTP.

## Reproduce

Inspect installed sources and docs in `node_modules/ai` and `node_modules/@ai-sdk/<provider>`. Probe the actual adapter and failing stage. For structured output inspect emitted JSON schema. For example, a provider rejected the URI format emitted by `z.string().url()`. Preserve local URL validation when adjusting incompatible constraints.

Live calls require prior authorization and an approved connection. Never silently substitute credentials. Prefer public synthetic input, disable storage where supported and avoid the Author database. Bound calls and time. Stop when causes are distinguishable. Repeat only for a specific change.

## Verify

Establish cause before changing retries, concurrency, deadlines or validation. Passing mocks or improved recovery cannot prove provider compatibility. Reopen diagnosis if symptoms recur.

Add a failing [regression test](../../../docs/development/guides/testing/verification.md#focused-tests) at the schema, adapter, deadline or IPC boundary. Apply the smallest demonstrated fix and rerun the probe. Preserve cancellation, stale-Revision checks and completion gates. Mark partial findings incomplete.

Remove probes and instrumentation. Report cause, results and remaining checks. Distinguish synthetic provider evidence from end-to-end Article verification.
