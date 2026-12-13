# ADR-014: Server AI module boundaries

- Status: Accepted (target architecture, implementation pending)
- Date: 2026-12-13
- Scope: Warplyn server and development tooling

## Context

The combined Editorial Engine exposes conversation, routing and generation. Editorial prompt construction also reaches into Assistant Skills. Authors need consistent writing behavior from Workspace and chat while routing and writing quality evolve independently.

## Decision

Keep one server with the layers in [ADR-001](adr-001-three-layer-server-and-electron.md). The following ownership rules apply to production imports, including type imports and re-exports.

- Assistant owns conversation, clarification, context selection, tool activation, bounded steps and intent verification. Its agent port carries Assistant events and cancellation. It consumes public capability and Skill contracts.
- Editorial owns writing workflows, evidence, validation and artifact policies. It accepts resolved guidance without chat state. Neither feature imports the other or consumes its engine events.
- Feature-owned capability handlers bind public use cases to a server-owned registry at composition. Workspace can call the same use cases directly. Validate schemas, scope, prerequisites, side effects and recovery eligibility before execution. Generate tool definitions from that registry. Preserve handoffs, exclusions and independent mutation checks in [ADR-011](adr-011-assistant-skills-and-bounded-capabilities.md).
- Skills owns catalog, package validation, resolution, history and recovery. Inject narrow request-status queries for recovery. Keep chat actions in Assistant. Skills cannot import agent execution or confer permissions.
- Shared model execution owns provider-neutral invocation, budgets and failure contracts without product imports. Keep application ports small and specific to their callers. Feature adapters translate SDK streams into feature events. Only infrastructure imports Vercel AI SDK and provider packages. Retain ToolLoopAgent and typed tools. Reconsider another orchestrator or MCP only for a demonstrated unmet requirement.

## Migration and verification

Introduce graph tests first. Probe dependency-cruiser against repository TypeScript resolution, including .js specifiers, aliases, literal dynamic imports, barrels, cycles and private subpaths. Use the existing checker approach if resolution is insufficient. Test legal and illegal fixtures and fail on unresolved local edges. Permit only enumerated existing edges with owners and removal issues. Reject new violations and obsolete exceptions in CI. Retire the combined interface and exceptions after both composition roots and evaluation callers migrate.

## Consequences

Adapters and explicit event mapping add code. They let Authors use writing operations without agent execution and keep provider changes independent of Article persistence.
