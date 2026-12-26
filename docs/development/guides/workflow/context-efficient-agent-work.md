# Agent work in a large codebase

1. Search with `rg` for the production owner, callers and focused tests. Follow relevant symbols and imports. Read whole files when structure matters.
2. Cover the requested behavior and affected callers with the smallest sufficient change. For longer tasks track the goal, owners, decisions, checks and remaining work.
3. Run focused checks before the [testing gates](../testing/verification.md). Repeat broad checks after relevant edits or failures. Review the production path against the request. Keep output to failing diagnostics and short summaries.

## App Model callers

For new or changed callers, test [ADR-007](../../architecture/adr-007-completion-gated-editorial-engine.md) with a deliberately pending generation. Verify editing, navigation and independent saves remain available. Test success, failure or cancellation, validation before dependent actions and late results after target changes or deletion.

## Plans and delegation

Use `docs/development/plans` only for active work needing durable handoff. Keep remaining work and unresolved checks in plans. Use Git history for completed implementation details and dated records for required acceptance evidence. Group steps by capability. Name current files or symbols, design decisions, checks and expected results. Include relevant errors, accessibility, localization, diagnostics and tests. Planning alone grants no implementation authority.

Before execution, refresh stale assumptions, assignments and references against current code. Run authorized steps and checks. Verify implementation and product records before declaring a plan or ADR complete. Resolve in-scope discrepancies. Move lasting decisions into ADRs or guides and delete completed plans.

Delegate only when requested by the user or applicable instructions and ownership separates cleanly. Record owners, files, dependencies, deliverables and checks. Assign each shared file once. Integrate in dependency order. The main agent verifies the result. Respect session model and tool constraints. If an agent is unavailable, report it and proceed sequentially where authorized.

## Renderer import boundaries

Keep `packages/web/src/application/` for feature-independent clients and adapters. Keep UI outside it and imports from Workspace, Settings and shell components out. `scripts/checks/architecture/web-import-boundaries.mjs` checks relative static imports, re-exports, import types and literal dynamic imports in production TypeScript. Review computed imports and aliases manually.

## Server import boundaries

Follow [ADR-001](../../architecture/adr-001-three-layer-server-and-electron.md) for layer ownership and [ADR-014](../../architecture/adr-014-server-ai-boundaries.md) for Assistant, Editorial, Skills, and model execution boundaries. Application owns use cases and feature ports; presentation adapts HTTP and IPC; infrastructure implements ports and owns privileged systems. Cross-feature imports use public contracts. Provider-neutral ports, budgets, and failure contracts stay in `application/model-execution`; provider SDK integration stays in infrastructure.

Run `npm run server:architecture:check` after changing server imports or ownership. It checks production dependency boundaries, cycles, unresolved imports, provider packages, feature contracts, and exception records. Review computed imports manually because static graph checks cannot prove their runtime targets.
