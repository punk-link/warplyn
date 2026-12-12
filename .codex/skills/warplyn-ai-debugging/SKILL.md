---
name: warplyn-ai-debugging
description: Diagnose slow, failed or recurring Warplyn Assistant and Editorial operations across providers, completion and Electron transport.
---

# Warplyn AI debugging

## Locate the failure

Read [ADR-004](../../../docs/development/architecture/adr-004-local-diagnostics.md) before collecting evidence and [ADR-007](../../../docs/development/architecture/adr-007-completion-gated-editorial-engine.md) for completion. Process streams may be ephemeral. Record only necessary timings, status and allowlisted codes. Exclude settings, secrets, payloads, Article text and raw errors.

Match the reported time to the attempt and verify the running Electron build. `editorial_provider_failed` covers rejection and invalid output. Separate Assistant deadlines from SDK and network timeouts. Trace the relevant stage under `packages/`.

- `server/src/application/assistant/` — deadlines, capabilities, completion and recovery.
- `server/src/infrastructure/editorial/` — engine, adapters, workflows and schemas. Trace Fact Check through extraction, matching/reuse, research, evaluation and final reply.
- `server/src/infrastructure/electron/`, `electron/src/presentation/preload-bridge.ts` and `web/src/application/desktop-client.ts` — compare stored and displayed errors. Test the isolated bridge separately from HTTP.

## Reproduce

Inspect installed sources and docs in `node_modules/ai` and `node_modules/@ai-sdk/<provider>`. Probe the actual adapter and failing stage. For structured output inspect emitted JSON schema. For example, a provider rejected the URI format emitted by `z.string().url()`. Preserve local URL validation when adjusting incompatible constraints.

Live calls require prior authorization and an approved connection. Never silently substitute credentials. Prefer public synthetic input, disable storage where supported and avoid the Author database. Bound calls and time. Stop when causes are distinguishable. Repeat only for a specific change.

## Verify

Establish cause before changing retries, concurrency, deadlines or validation. Passing mocks or improved recovery cannot prove provider compatibility. Reopen diagnosis if symptoms recur.

Add a failing [regression test](../../../docs/development/guides/testing.md#focused-tests) at the schema, adapter, deadline or IPC boundary. Apply the smallest demonstrated fix and rerun the probe. Preserve cancellation, stale-Revision checks and completion gates. Mark partial findings incomplete.

Remove probes and instrumentation. Report cause, results and remaining checks. Distinguish synthetic provider evidence from end-to-end Article verification.
