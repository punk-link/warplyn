# ADR-016: Bounded model execution and recovery

- Status: Accepted (target architecture, implementation pending)
- Date: 2026-12-13
- Scope: Warplyn server and development tooling

## Context

Independent SDK defaults and application retries can multiply latency and cost. A stream can fail after a tool has already changed local state.

## Decision

Use one retry owner per call. Count every provider attempt, including SDK retries, against the parent operation. Disable SDK retries where application policy retries. Propagate cancellation, an absolute deadline, call and correction limits and output limits through agent steps, tools and required verification. Independent background metadata retains its own deadline under [ADR-007](adr-007-completion-gated-editorial-engine.md).

Classify structured SDK errors, provider codes, HTTP status, cancellation reasons and validation outcomes before mapping safe public errors. Unknown failures stop. Follow [ADR-004](adr-004-local-diagnostics.md). Never silently change connection, provider, storage, model or authorized context.

| Condition | Permitted response |
| --- | --- |
| Temporary network failure, throttling or unavailable provider before output | Retry only eligible replay-safe calls with bounded jittered backoff. Respect Retry-After or stop if it cannot fit. |
| Expired continuation | Clear only the matching session. Restart only with equivalent authorized context and remaining budget. |
| Partial stream or missing completion | Discard uncommitted output. Stop unless the consumer can explicitly replace the attempt. Never concatenate retries. |
| Mutation or uncertain commit | Reconcile against authoritative local state. Return committed success or stop on uncertainty. Never replay a whole turn. |
| Cancellation, expired deadline, stale target, denied authority, unsupported configuration or credentials | Stop pending work. Preserve committed outcomes. |
| Correctable argument or output defect | Default to stopping. An evaluated opt-in policy may return safe feedback for one correction with fresh authorization and full validation. |

## Verification and consequences

Input reservations include both prompt UTF-8 bytes and serialized tool-definition UTF-8 bytes. Usage reconciliation requires independently valid nonnegative safe-integer input and output counts and a safe-integer sum; absent or malformed components retain the full reservation.

Author request execution carries an in-memory ledger through asynchronous operation scope and nested model work. The current internal limits are 32 provider attempts, zero corrective calls (correction remains disabled), and 2,000,000 token units. Each SDK invocation reserves prompt UTF-8 bytes plus its output allowance before contacting a provider; output is bounded to 8,192 tokens per call. Prompt bytes are a conservative accounting estimate, not billing data. Complete reported input and output usage replaces that reservation; missing, failed, cancelled or malformed usage retains it. Reported overages block further reservations. Attempts are never refunded. Background title and Revision-description generation start independent ledgers. These bounds stop runaway nested work while preserving already committed outcomes and Author approval authority.

Test connection, first-token and inactivity limits within the total deadline using a fake clock and scripted streams. Abort backoff and queued work promptly. Test late completion, interrupted writes, isolation across connections and independent saves. Preserve Fact Check checkpoints and local-only operations. Bound concurrency per connection where contention is demonstrated. Extra attempts can incur charges. Require evidence under [ADR-017](adr-017-ai-evaluation.md) before enabling reflection or circuit breaking.

Keep circuit breaking disabled until provider-specific evidence establishes a minimum sample count, a bounded observation window, and thresholds that distinguish transient pre-output provider failures from cancellations, deadlines, authentication, unsupported configuration, validation failures, partial output, and unknown errors. Any evaluated breaker must scope state to the selected connection and provider, use a bounded cooldown with a single half-open probe, and return a safe failure while open. It must never switch providers, models, storage, or authorized context. Do not add durable breaker state without separate approval.
