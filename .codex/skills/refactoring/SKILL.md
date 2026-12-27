---
name: refactoring
description: Apply Warplyn structure, naming and export rules when planning, writing or reviewing code.
---

# Refactoring

Stay within the request. Plans and reviews alone authorize no edits. Follow AGENTS.md for architecture, product impact and verification.

## Responsibilities

- Give each function or method one responsibility. Orchestrators sequence named operations. Extract separate work into focused functions or private methods.
- Keep an orchestrator at one abstraction level: validate, execute, inspect, grade and assemble results through named operations. Extract a phase when its purpose needs a separate explanation, even without branches. Give helpers focused inputs; do not pass a large mutable context to hide dependencies or split functions into arbitrary chunks.
- Review functions at 40 nonblank, noncomment body lines or 20 statements. New functions must stay within 60 body lines and 25 statements. `npm run function-size:check` enforces this independently of complexity and includes test helpers. Nested function bodies are measured separately; direct `test`, `it` and `describe` registration callbacks are excluded, not their helpers or nested callbacks.
- Existing oversized functions remain visible review debt. The Git comparison rejects added statements in oversized functions and functions newly crossing 60 body lines; formatting-only changes and recognized moves preserve their baseline. Do not treat a passing size check as proof of a single responsibility. Review long declarative mappings rather than granting blanket data-builder exemptions.
- Target cognitive complexity below 10, including callbacks. Review 10–15 and simplify where clarity improves. Scores ≥16 fail. Avoid arbitrary splits to lower scores.
- Follow [parameter and property counting rules](../../../docs/development/guides/testing/verification.md#commands). Group properties by domain concept even below the limit. Each group must meet the limit. Avoid generic bags, nesting or inheritance to hide excess properties.
- Keep exported object contracts and returned records to about ten top-level members. Group related values under explicit domain names when a shape grows beyond that.
- For `packages/server`, preserve the layer and feature ownership in [ADR-001](../../../docs/development/architecture/adr-001-three-layer-server-and-electron.md) and [ADR-014](../../../docs/development/architecture/adr-014-server-ai-boundaries.md). Run `npm run server:architecture:check` after changing server imports or ownership.

## Directories and ownership

- Follow the [documentation hierarchy](../../../docs/README.md) when grooming repository knowledge. Separate current procedures, reference contracts, dated evidence and active plans. Keep the machine-readable product model and versioned release records at their stable root paths; regenerate derived inventories and preserve historical acceptance claims when rebasing links.

- Within each layer and feature, group files by cohesive responsibility or workflow. Preserve existing application, infrastructure and presentation boundaries; directory cleanup does not change architectural ownership.
- Introduce a subdirectory when independently meaningful responsibilities share one directory. File count prompts inspection, not a fixed limit or mechanical split.
- Name directories for their purpose. Avoid miscellaneous `helpers`, `common`, `utils`, `models` or package-wide `services` buckets that mix unrelated owners.
- Keep contracts and production supporting functions beside the behavior they describe. In every workspace under `packages/`, keep tests in `tests/`, mirroring the layer and feature paths under `src/`. Keep test-local helpers beside their tests and reusable package fixtures in `test-support/`. Tests remain in their owning package and may import implementation modules directly.
- Keep private helpers with their sole caller. Put only genuinely shared contracts and cross-workflow composition at a common parent; do not add a shared directory for convenience.
- In server application features, put injected behavioral interfaces (stores, agents, generators, providers,
  executors and other ports) in `ports/` under their owning feature or subfeature. Keep request, event,
  result and configuration data beside their workflow; do not classify a type as a port just because it
  is an interface. Keep composition dependency groups at composition. Adapter-local protocols remain
  with their infrastructure owner, and transport-neutral runtime contracts remain in `src/contracts`.
- Subdivide features and substantial workflows across packages by role: `services/` for use-case implementations,
  `ports/` for injected interfaces, `entities/` for domain objects with identity, `errors/` for failures
  and their mapping, `results/` for operation outcomes, and `requests/` or `events/` for those contracts.
  Keep feature roots for navigation and composition rather than mixing these roles. Apply role groups
  under the narrowest meaningful workflow, not in package-wide buckets. Keep service-private helpers
  with the implementation and workflow support with its owner; do not create a generic helpers folder.
  Do not label every interface an entity. Preserve canonical entities in `shared` instead of copying
  them into server features. Shared error/result utilities may remain together under application errors.
  Mirror moved implementation owners in tests and preserve explicit public API declarations.
- Apply the [package ownership guide](../../../docs/development/guides/workflow/package-feature-ownership.md)
  to every package during structural audits. Renderer features separate components, hooks and contracts;
  Electron separates ports, adapters, contracts, validation and recovery; evaluation separates scenarios,
  execution, grading and results; shared separates canonical entities, protocols and pure policies.
  Classify actual declarations and behavior, not filenames alone. A file named configuration or manifest
  may perform filesystem work and belongs with its runtime owner. Keep public facades and framework entry
  points stable, and preserve cohesive shared protocols without copying entities or adding wrapper barrels.
- Port placement and public visibility are independent. Declare cross-feature entry points in
  `scripts/checks/architecture/server-feature-public-api.mjs`; neither `ports/`, `contracts/` nor
  `index.ts` automatically grants access. Keep private ports private, preserve existing public facades
  and stricter feature prohibitions, and add positive and negative boundary fixtures after moves.
- Follow [renderer ownership](../../../docs/development/guides/workflow/renderer-code-ownership.md) for editor and Assistant UI responsibilities and mirrored tests.
- Follow [evaluation ownership](../../../docs/development/guides/ai/evaluation-code-ownership.md) for scenario definitions, runtime, faults, observation and grading; preserve public package exports when moving internals.
- Organize repository scripts by workflow ownership as described in [scripts](../../../scripts/README.md). Keep script tests beside their owners and discover them recursively. Split large tooling areas by execution, evidence, reporting or other meaningful responsibilities; preserve public npm command names when moving their implementations.
- Organize end-to-end journeys by runtime and feature as described in [E2E](../../../e2e/README.md), with reusable fixtures owned by each runtime. Audit both Playwright discovery lists after moves and preserve native dictionary serialization. Follow [site ownership](../../../site/README.md) for public-site sources; keep page entry points, published routes and public asset URLs stable when grouping internal code.
- Preserve descriptive filenames after moving files. Keep imports between responsibility groups explicit; avoid catch-all barrels that hide internal dependencies. Enforce meaningful dependency boundaries with the architecture checker when they express an actual dependency rule.
- When moving files, update callers, module mock specifiers, `import.meta.url` resource paths, test discovery, script imports, source fingerprints, release-impact matching, product evidence and documentation links. Check recursive discovery explicitly, including TSX; a green build alone does not prove moved tests still run.
- Keep test sources and generated test outputs outside production builds and packaged archives. Check the final artifacts: TypeScript exclusions do not control which package-root directories a desktop packager copies.

## Files and exports

- For production files, aim for fewer than 300 lines and stay below 350 including comments and blanks. A focused test suite may exceed 350 lines when its setup and scenarios cover one cohesive behavior; split at real behavior boundaries rather than mechanically.
- Name files for their responsibility. Match classes and interfaces to kebab-case files by domain and actual role, e.g. `ArticleRepository` in `article-repository.ts`. Keep required framework and tool names.
- Allow one major export per source file (class, interface, type or component). Separate independently meaningful declarations. Keep private helpers with their sole caller. Cohesive standalone functions may share a file.
- Keep a derived return-type alias with the function it describes. Do not mechanically extract aliases into files that import their originating implementation only to compute its type.
- In `packages/shared`, related contracts and synchronous primitives may stay together. Preserve feature organization and public exports. Re-export-only entry points may preserve APIs elsewhere too.

## Verify

Normalize multiline array entries as well as call arguments, parameters and object properties.
Use the configured ESLint autofix rather than manual partial wrapping. Keep compact short arrays or
fully expanded entries; never join adjacent multiline calls on one line. Rule regressions must cover
nested lists, comments, elisions, parenthesized expressions, typed destructuring and fix idempotence.

Keep shared lint/core command definitions in `scripts/verification/verification-commands.mjs`.
Preserve each runner's ordering, arguments and failure policy. When reorganizing CI, preserve job
identities, platform acceptance steps, evidence retention and publication guards and permissions.
Keep PR verification separate from release publication; validate workflow contracts without publishing.

Repository size and complexity gates share Git-aware JavaScript/TypeScript source discovery, including
root configuration, tooling, site and E2E. Do not introduce directory allowlists that silently omit new
owners. Preserve test-registration exemptions while measuring helpers, and add scope regressions when
changing discovery. Keep [ESLint rule registration](../../../eslint-rules/README.md) separate from implementations.

Identify the violation, behavior to preserve, callers and focused tests. Make the smallest compliant change and update affected imports and callers. Test through existing callers.

Review changed functions, filenames, line counts and exports. Run `npm run complexity:check`. If unavailable, inspect nesting and control flow manually and disclose the missing measurement. Cyclomatic complexity cannot verify this limit. Report unresolved violations.

`npm run complexity:check` also runs the function-size gate. Core verification runs both checks independently.
