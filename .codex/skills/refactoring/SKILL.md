---
name: refactoring
description: Audit Warplyn package structure, plan or review file moves, and reorganize workflows or ownership boundaries.
---

# Refactoring

Follow [AGENTS.md](../../../AGENTS.md) for everyday code rules, product impact and verification.
Identify the responsibility being moved, behavior to preserve, callers and focused tests.
Make the smallest change that resolves the ownership problem. Test through existing callers.

## Directories and ownership

- Follow the [documentation hierarchy](../../../docs/README.md) when grooming repository knowledge. Separate current procedures, reference contracts, dated evidence and active plans. Keep the machine-readable product model and versioned release records at their stable root paths; regenerate derived inventories and preserve historical acceptance claims when rebasing links.
- Within each layer and feature, group files by cohesive responsibility or workflow. Preserve existing application, infrastructure and presentation boundaries; directory cleanup does not change architectural ownership.
- Introduce a subdirectory when independently meaningful responsibilities share one directory. File count prompts inspection, not a fixed limit or mechanical split.
- Name directories for their purpose. Avoid miscellaneous `helpers`, `common`, `utils`, `models` or package-wide `services` buckets that mix unrelated owners.
- Keep contracts and supporting functions beside their behavior. Reserve common parents for genuinely shared contracts and cross-workflow composition.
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
  to every package during structural audits. Classify actual declarations and behavior, not filenames alone. A file named configuration or manifest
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

## Tooling and CI moves

Keep shared lint/core command definitions in `scripts/verification/verification-commands.mjs`.
Preserve each runner's ordering, arguments and failure policy. When reorganizing CI, preserve job
identities, platform acceptance steps, evidence retention and publication guards and permissions.
Keep PR verification separate from release publication; validate workflow contracts without publishing.

Repository size and complexity gates share Git-aware JavaScript/TypeScript source discovery, including
root configuration, tooling, site and E2E. Do not introduce directory allowlists that silently omit new
owners. Preserve test-registration exemptions while measuring helpers, and add scope regressions when
changing discovery. Keep [ESLint rule registration](../../../eslint-rules/README.md) separate from implementations.
