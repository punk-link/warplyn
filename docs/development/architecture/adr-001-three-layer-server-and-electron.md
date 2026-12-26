# ADR-001: Three-layer server architecture and Electron readiness

- Status: Accepted
- Date: 2026-08-08
- Updated: 2026-12-13
- Scope: `packages/server`, shared application contracts, and Electron integration

## Context

Authors need the same local-first behavior in Electron and the development browser, with credentials and local data isolated from the renderer.

## Decision

Separate the local service into presentation, application, and infrastructure.

- Presentation validates and adapts HTTP or IPC requests, streams domain events, and maps safe errors.
- Application owns use cases and product invariants through narrow, feature-owned ports. It imports no transport, database, filesystem, configuration, or provider implementations.
- Infrastructure implements those ports and owns privileged systems.
- Composition roots construct infrastructure and inject application services into presentation. Presentation does not construct or directly depend on persistence repositories.

Both runtimes reuse the same application behavior and SQLite persistence. Shared contracts are transport-neutral and renderer-safe under [ADR-002](adr-002-shared-contract-organization.md). Electron exposes a finite, context-isolated bridge under [ADR-008](adr-008-loopback-service-trust-boundary.md).

Local composition constructs Skill sources, revision storage, and the change journal, then injects the catalog and Author Skill service. Startup explicitly recovers incomplete Skill changes against persisted Assistant request status before exposing application services. Constructing application services does not run recovery or choose storage paths. Prompt construction receives its built-in Skill source explicitly.

Keep services focused, group dependencies by responsibility, and name operations for their domain effect consistently across ports and callers. Additional abstractions require a demonstrated need.

Production server builds include only runtime implementation and instruction assets. Mirrored `tests` and `test-support`
use separate TypeScript projects and output directories. Server-specific fixtures stay in `packages/server/test-support`;
the development workspace `packages/ai-evaluation` owns scenario execution, grading, budgets and diagnostics.
It consumes declared server testing ports rather than implementation imports. Production cannot import either tooling area.
The reusable fixture project depends on production server; evaluation depends on those projects; the server test project
may depend on evaluation. This direction preserves an acyclic build graph without a production dependency on evaluation.

Application decisions use typed results for expected validation, configuration, missing-resource, and conflict outcomes. Operation implementations compose these before dependent generation or persistence. Existing public service, client, and stream boundaries preserve safe error/status contracts and conflict recovery payloads. Unexpected faults remain exceptions. Transactions, streaming, cancellation, completion, rollback, and background work retain explicit orchestration. The [application result guide](../guides/implementation/application-results.md) records production owners, compatibility mappings, and the reviewed exceptions at trust, integrity, and lifecycle boundaries.

Enforce the module boundaries in [ADR-014](adr-014-server-ai-boundaries.md) with executable import checks in CI. Composition binds feature ports in both runtimes. Any temporary dependency exception must identify its exact edge, owner, reason, and removal issue; CI rejects new and obsolete exceptions.

## Consequences

Authors get consistent behavior across runtimes. Explicit composition requires some wiring, but no dependency-injection container, service locator, event bus, CQRS layer, or aggregate repository facade.

## Verification and references

Adapter and import-boundary checks must prove renderer-safe contracts and shared application behavior. Use the [agent-work guide](../guides/workflow/context-efficient-agent-work.md) to locate current owners and the [testing guide](../guides/testing/verification.md) for checks. [ADR-005](adr-005-article-state-and-consistency.md) owns Article consistency; [ADR-007](adr-007-completion-gated-editorial-engine.md) owns generated-output completion.
