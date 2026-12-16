# Server architecture boundary checks (#184)

Status: Implemented on 2026-12-16 for [#184](https://github.com/punk-link/warplyn/issues/184), under [roadmap #183](https://github.com/punk-link/warplyn/issues/183). Retained in the repository at the user's request.

## Goal and scope

Add executable dependency checks for `packages/server/src` and require them in core CI before the #183 migrations begin. Authors benefit when chat and Workspace keep the same safe writing operation as the server is refactored. The tradeoff is a maintained graph configuration and a temporary, owned exception list while legacy edges are removed.

Keep the implementation PR limited to tooling, fixtures, dependency metadata, and CI wiring. Do not move production code or change runtime behavior. Preserve [ADR-001](../architecture/adr-001-three-layer-server-and-electron.md), [ADR-004](../architecture/adr-004-local-diagnostics.md), [ADR-007](../architecture/adr-007-completion-gated-editorial-engine.md), [ADR-011](../architecture/adr-011-assistant-skills-and-bounded-capabilities.md), and [ADR-014](../architecture/adr-014-server-ai-boundaries.md). No product-model change is expected.

## Analyzer choice and probe

Use dependency-cruiser 18.9.1 with the repository's TypeScript 5.9.3 and `packages/server/tsconfig.json` using `tsPreCompilationDeps: true`. The committed check resolves NodeNext-style `./module.js` specifiers to `.ts` sources and follows the server's `@skladno/shared` path mapping. On implementation, the explicit `packages/server/src/**/*.ts` scan found 255 production server files and 283 graph modules. The checker recognizes 90 exact, owned legacy edges, with zero unresolved imports. The original 841 server-local edge count is a dated discovery baseline.

Two probe details must remain covered by the tests:

- Passing `packages/server/src/` as a directory produced an empty graph in this invocation. Pass an explicit TypeScript glob and fail if the analyzer reports zero modules or zero source files.
- The temporary `npm exec` probe did not discover the repository TypeScript compiler until it was made available through `NODE_PATH`. The installed-project check now confirms the compiler is available without that adjustment and fails if TypeScript parsing is unavailable.

The relevant analyzer options are documented in the [dependency-cruiser TypeScript configuration reference](https://github.com/sverweij/dependency-cruiser/blob/main/doc/options-reference.md#tsconfig-use-a-typescript-configuration-file-project).

## Target rules

Scope architecture rules to production modules. Exclude `*.test.ts`, `*.test-utils.ts`, and `src/test-support/**` from production rules; keep their provider and fixture imports outside the runtime graph. Include type-only imports, re-exports, import types, and literal dynamic imports.

| Boundary | Allowed | Prohibited |
| --- | --- | --- |
| Server layers | Presentation to application; infrastructure to application ports; `index.ts`, `local-application.ts`, `create-local-skills.ts`, and the public `electron.ts` facade | Application to presentation or infrastructure; presentation to infrastructure; any other server module importing infrastructure |
| Provider SDK | Infrastructure production adapters | Any non-infrastructure server module importing `ai`, `@ai-sdk/*`, or provider packages |
| Assistant and Editorial | Cross-feature calls through public, feature-neutral contracts | Either feature importing the other's implementation or engine events |
| Skills | Assistant consuming public Skill contracts; infrastructure implementing Skill ports | Skills importing Assistant execution, or Skill imports granting authority |
| Model execution | Its own provider-neutral contracts and shared application errors | Model execution importing other application modules or provider SDK types |
| Cycles and resolution | Resolved local edges | Production cycles and unresolved local imports |

Permit imports from infrastructure only within infrastructure modules and the four named entrypoints above. Dedicated layer rules reject application and presentation imports; a repository-wide rule catches every other server directory. Provider SDK imports are limited to infrastructure. `src/electron.ts` is the package's public Electron facade; its infrastructure imports are reviewed public re-exports. Do not grant exemptions to all root-level files or to a directory pattern. `packages/shared` remains a public contract dependency and is not an excuse to follow or grandfather unrelated shared-package cycles.

## Existing graph and exception ownership

The exception manifest must contain individual source/target pairs, never broad glob exemptions. Each entry needs a concise reason, a responsible owner, and a removal issue. The checker must fail when an unlisted edge appears, when an exception no longer matches a live edge, when entries are duplicated, or when owner/removal metadata is missing. Unresolved local edges cannot be excepted.

Every exception now has an owner and a removal issue:

| Current legacy edge family | Current owner / removal issue |
| --- | --- |
| Assistant → Editorial imports and Assistant/Editorial event or workflow coupling | #191 for agent events and Editorial workflows; #190 for capability catalog and binding; #187 for Skill-guidance and resolution paths. Each pair is assigned in the manifest. |
| Assistant → private Skill implementation imports | #187 for resolution, catalog, and recovery; #190 for capability and chat-action binding. Each pair is assigned in the manifest. |
| Editorial → Skills and Skills → Assistant or Editorial imports | #187. |
| `application/editorial/workflow-prompt.ts` importing `ai` | #188; infrastructure SDK adapters remain allowed. |
| `application/assistant/assistant-store.ts` ↔ `application/assistant/requests/conversation-history.ts` and `application/editorial/editorial-service.ts` ↔ `application/editorial/prepare-editorial-stream.ts` | #191. |
| `application/assistant/skills/author-skill-change-journal.ts` ↔ `application/assistant/skills/author-skill-journal-entry.ts` | #187. |
| `application/create-application-services-options.ts` ↔ `application/create-application-services.ts` | #190. |

Eight production Presentation → Infrastructure type edges are assigned to [#201](https://github.com/punk-link/warplyn/issues/201), which removes the imports by moving config, diagnostics, and backup transfer contracts behind application-owned or layer-neutral contracts:

- `presentation/server.ts` → `infrastructure/configuration/config.ts`
- `presentation/server.ts` → `infrastructure/diagnostics/local-diagnostics.ts`
- `presentation/server.ts` → `infrastructure/persistence/backup-bundle-transfer-service.ts`
- `presentation/routes/create-presentation-router.ts` → `infrastructure/diagnostics/local-diagnostics.ts`
- `presentation/routes/create-presentation-router.ts` → `infrastructure/persistence/backup-bundle-transfer-service.ts`
- `presentation/routes/assistant-route.ts` → `infrastructure/diagnostics/local-diagnostics.ts`
- `presentation/routes/backup-bundle-route.ts` → `infrastructure/persistence/backup-bundle-transfer-service.ts`
- `presentation/routes/settings-route.ts` → `infrastructure/diagnostics/local-diagnostics.ts`

The test-only `presentation/editorial-integration.test-utils.ts` → `infrastructure/persistence/index.ts` edge is excluded from production rules.

## Implementation record

1. **Scanning — complete.** Pin `dependency-cruiser` 18.9.1 as a dev dependency. Use the real server tsconfig, an explicit TypeScript glob, pre-compilation dependencies, and checks for a nonempty graph, at least one production source, and available TypeScript parsing.
2. **Rules and scope — complete.** Enforce server layers, named composition entrypoints, provider SDK ownership, Assistant/Editorial and Skill boundaries, model-execution independence from all other application modules, cycles, and import resolution. Exclude tests and test support from production checks.
3. **Legacy inventory — complete.** Record all 90 current violations as exact source/target pairs with owner, reason, and removal issue. Assign presentation/infrastructure edges to #201 and the other families to #187, #188, #190, and #191.
4. **Synthetic fixtures — complete.** Assert exact prohibited edges; test all four allowed entrypoints, nested-directory bypasses, value/type imports, aliases, re-exports, literal dynamic imports, SDK restrictions, feature and Skill imports, cycles, unresolved imports, scanner-empty/incomplete/unparsed reports, test/test-support exclusions, and exception metadata. No paid provider calls are used.
5. **CI wiring — complete.** Add `npm run server:architecture:check` and run the analyzer from `npm run lint` and `scripts/verify-core.mjs`.
6. **Verification — recorded below.** Follow the applicable gates in [testing.md](../guides/testing.md). Browser and Electron journeys are not expected for this enforcement-only change.

## Completion conditions

- CI checks all intended production server modules and fails if scanning finds none, even when the graph contains nonproduction modules.
- Layer, SDK, feature, Skills, model-independence, cycle, and resolution constraints are tested with positive and negative synthetic cases.
- Exceptions are exact, owner-backed, removal-issue-backed, and one-to-one with live violations; stale, broad, unowned, or unresolved exceptions fail.
- `npm run lint` and the core CI job run the check; no runtime behavior, storage, network, or provider-call behavior changes.

## Verification and retention

The original ownership gaps are resolved: #201 owns all eight Presentation → Infrastructure edges, and the exact remaining imports and cycles are assigned to #187, #188, #190, and #191. Keep this plan as the implementation record; do not delete it after the work is handed off.

- `node --test scripts/server-architecture-boundaries.test.mjs` — passed, 6 tests.
- `npm run server:architecture:check` — passed; checked 255 production server files and 283 graph modules, with 90 exact legacy edges and no unresolved imports.
- `npm run lint` — passed, including the architecture check and ESLint.
- `npm run verify:core` — passed all static checks and workspace tests: 167 repository script tests, 98 Electron tests, 429 server tests, 39 shared tests, and 476 web tests passed. Two server tests were skipped by their platform guards.
- `npm run docs:check`, `git diff --check`, and `npm audit --omit=dev --audit-level=high` — passed; the production dependency audit found zero vulnerabilities.
- Browser and desktop journeys were not run because this change only adds static architecture tooling and fixtures; no UI or Electron behavior changed.
