# ADR-014: Server AI module boundaries

- Status: Accepted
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
- `application/model-execution` owns provider-neutral invocation ports, budgets and failure contracts without feature imports. Keep ports small and specific to their callers. Infrastructure adapters implement them and translate SDK streams into feature events. Only infrastructure imports Vercel AI SDK and provider packages. Retain ToolLoopAgent and typed tools. Reconsider another orchestrator or MCP only for a demonstrated unmet requirement.

## Verification

Application behavioral ports live in `ports/` under their owning feature or subfeature: persistence,
agents, generators, providers and execution interfaces follow the same rule. Request, event, result
and configuration data stay beside their workflow. Composition dependency groups stay at composition;
infrastructure adapter protocols and transport-neutral runtime contracts retain their existing owners.

Responsibilities are subdivided within each feature and substantial workflow: `services/` contains
use-case implementations, `ports/` injected behavior, `entities/` domain objects with identity,
`errors/` failure types and mappings, `results/` operation outcomes, and `requests/` and `events/`
their respective contracts. Keep roots for navigation and composition, and helpers with their owning
implementation or workflow. Canonical Article, Draft and Revision entities remain in `shared`;
server-owned Skill entities stay under their Skill workflow. Shared application error/result utilities
remain a cohesive error-handling owner.

Public visibility is declared in
`scripts/checks/architecture/server-feature-public-api.mjs`, independently of file placement.
New files in `ports/` or `contracts/`, and new `index.ts` files, remain private until explicitly declared.
The existing Skill facade remains a named public entry point. Stricter Assistant, Editorial and Skill
dependency prohibitions still apply to declared public entries.

`npm run server:architecture:check` runs dependency-cruiser and supplementary checks for production imports, including layer and feature boundaries, provider packages, cycles, unresolved imports, and exact exception records. Its fixtures cover legal and forbidden edges and graph failures. CI rejects new violations and exceptions that no longer match a live edge. Temporary exceptions must name the exact source and target, owner, reason, and removal issue.

## Consequences

Adapters and explicit event mapping add code. They let Authors use writing operations without agent execution and keep provider changes independent of Article persistence.
