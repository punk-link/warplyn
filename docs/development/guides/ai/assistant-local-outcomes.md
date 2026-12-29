# Local Assistant outcome reports

Assistant orchestration retains content-free measurements to help find failure points without collecting Author writing. Reports describe execution, never routing correctness. Wrong-capability selection still requires explicit feedback or controlled evaluation evidence. The local report stays on the device. Optional desktop telemetry uses the current run only.

## Read and clear

In the desktop renderer's developer console, use `await window.skladno.getAssistantOutcomeReport()` and `await window.skladno.clearAssistantOutcomeReport()`. These finite preload methods accept no arguments and use the existing trusted sender boundary. No dashboard or normal Author workflow is added.

For a packaged diagnostic session, close the app and launch its installed executable with `--remote-debugging-address=127.0.0.1 --remote-debugging-port=9222`. In Chromium's `chrome://inspect/#devices`, configure `localhost:9222`, inspect the Warplyn renderer target, and run the methods above in its console. This uses Electron's existing operator-enabled debugging path; the reporting API itself has only the finite local read and clear operations.

For the browser development service, `GET /api/assistant/outcomes` returns the same aggregate JSON and `DELETE /api/assistant/outcomes` clears it (204, no body). For example, use `Invoke-RestMethod http://127.0.0.1:8787/api/assistant/outcomes` with the configured local port. Reads set `Cache-Control: no-store`; existing configured-origin checks protect both methods. This is local reporting, with no export command or external recipient. Another process running as the same OS user can access loopback, as with the existing service.

## Analyze shared outcomes

In PostHog, filter `ai_operation_finished` to `operation = assistant` and events with `assistant.outcome`. Count events for the run total. Break down by `assistant.outcome` or `assistant.artifact`. For the discovery miss rate, divide runs with `assistant.discoveryMisses > 0` by all runs in that filtered sample. Compare `assistant.stepCount`, `assistant.stepDurationMs` and `assistant.durationMs` by app version. The outer elapsed time includes preparation. A completed partial save can have a failed orchestration outcome.

Only operations begun and completed under the same enabled consent generation qualify. Delivery is best effort. Local clear affects only the in-memory report. Turning off sharing clears queued events. No report history is sent when sharing starts.

## Meaning and bounds

- Runs count terminal streamed Assistant requests, including direct Skill entry points. Rejected preparation attempts count as validation failures with zero steps. Prepared requests never streamed do not count. Retries are separate attempts.
- Terminal outcomes are `completed`, `cancelled`, `step_exhaustion`, `validation_failure`, `completion_failure`, or `failed`. Cancellation wins over failure classification; explicit SDK exhaustion wins over validation failure. Completion failure means application completion/authorization/persistence failed, including persistence of interrupted Findings. Invalid or incomplete model output before that phase is validation failure. Other errors and deadlines are failed runs.
- A discovery miss is a production discovery call returning neither a callable capability nor a Workspace handoff. Empty results and explicitly excluded-only matches count. It can coexist with a completed clarification; it is no claim about Author intent or capability choice.
- Steps count started SDK orchestration turns, including interrupted turns, up to six per run. Completed step timing ends at the SDK step-end callback, before application completion and persistence; interrupted timing ends when the run terminates. The callback preserves existing stage diagnostics and telemetry. Step durations include tool execution; they overlap run duration and are not model latency or token usage. Direct flows without the SDK orchestration loop have zero SDK steps.
- Artifact categories come only from the persisted application completion event: Proposal (including combined Proposal/Findings), translation, Findings, partial Findings, alternatives or applied edit. Conversation/Skill management has `none`. A generated tool result alone is not a completed artifact. An interruption retaining Findings preserves its bounded failure reason, including validation failure for invalid output, incomplete streams or missing completion, and separately counts the retained artifact. Cancellation, step exhaustion and completion failure retain precedence over validation failure. Explicit cancellation retains no Findings under the existing completion policy.
- Retain the latest 256 terminal measurements. Clamp run duration and summed step duration to 600,000 ms each and discovery misses to six per run. Report totals sum only retained measurements. Values can be censored at those bounds and are operational hints, not a full usage ledger. Only totals are exposed, with no per-run rows, timestamps, IDs, capability names, Skill names, providers or models.

## Lifecycle and isolation

Retention belongs to one application-service instance in RAM. Explicit clear removes all measurements and invalidates already-started runs so late completions cannot repopulate the cleared report. New requests can immediately record again. Restart, backup restoration and data-directory/database replacement construct a new application with an empty report. Closing a database does not serialize these measurements; disposal of its application instance releases them. Deleting an Article does not affect anonymous aggregate totals.

Creating a backup leaves the current in-memory report unchanged and includes none of it in SQLite or Skill bundles. Restoring a backup never restores reports. Local retention adds no database schema, migration, file, queue or process-stream output. No historical reconstruction from conversation records takes place. Rejected restores before application replacement keep the current report; replacement/recovery instances start empty.

Recording receives only finite observation categories and numeric durations, never Article identity/content, request IDs, prompts, outputs, tool arguments, credentials, provider payloads or errors. Scalar fields are reconstructed and validated at retention; extra properties and unknown outcome/artifact categories are discarded. Recording uses bounded memory operations without I/O, promises, retries or awaits. Every recording call is failure-isolated from editorial execution, including final persistence and error propagation.

## Security review and verification

The transport addition is limited to reading anonymous aggregates and clearing this ephemeral store. Existing HTTP origins and Electron sender validation remain required; IPC rejects arguments and grants no filesystem, database, provider, network or publication authority. No new destinations, privileged handles, telemetry fields or stored private context are introduced. This is the security review scope under [ADR-008](../../architecture/adr-008-loopback-service-trust-boundary.md).

Focused aggregate and production integration tests cover privacy exclusions, allowlists, numeric limits, retention, clear generations, real discovery/SDK exhaustion, persisted artifacts, cancellation, validation and completion failure, and throwing recorder isolation. Desktop journeys exercise preload access and restart clearing. See [verification](../testing/verification.md), [ADR-004](../../architecture/adr-004-local-diagnostics.md) and [ADR-011](../../architecture/adr-011-assistant-skills-and-bounded-capabilities.md).
