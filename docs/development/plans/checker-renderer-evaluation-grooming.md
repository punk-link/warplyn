# Checker, renderer and evaluation grooming

User authorizes three sequential phases and a separate commit after each. Stop after all three are
verified and committed. No delegation authorized. Base: 5608186e; initial working tree clean.

1. Close checker coverage gaps: align JS/TS extensions, document specialized scopes, add regressions;
   preserve thresholds and exemptions, resolve newly exposed violations, verify core and commit.
2. Reorganize renderer editor and Assistant UI by responsibility. Preserve behavior, mirror test
   ownership, update imports/mocks/product evidence/docs and inventories. Verify core, browser and
   packaged desktop journeys; commit.
3. Reorganize Assistant evaluation internals by scenarios, runtime, faults, observation and grading.
   Update callers, tests, fingerprints, product evidence and inventories. Verify applicable gates;
   remove this plan and commit.

Use refactoring skill and development verification guide. Read owners before moves. Keep APIs and
published routes stable; no compatibility barrels for internal moves. Product impact/lookup precede
ownership changes. Git-aware discovery must retain new directories and TSX. No check weakening.

Phase 1 complete: shared extension policy; line length, package TypeScript data shapes, renderer and
server import boundaries, evaluation boundaries and model-call discovery cover their intended module
extensions. Regression tests and full core passed; zero complexity/size reviews. Product impact checked.
Phase 1 committed as 8c94cee2. Temporary relocation tooling is in the OS temp directory:
`warplyn-prepare-relocations.mjs`; it emits apply_patch files and does not mutate source itself.

Phase 2 implementation complete: editor notes, clipboard, Markdown, selection, toolbar and plugins
have named owners; context menus use their existing owner. Assistant composer, timeline and message
presentation are grouped. Editor plugins and selection capture were split into focused modules;
composer contracts are imported directly, and SelectionChip has its own module. Tests moved with
owners; product records, generated inventories and historical test links are updated. Renderer
ownership guide added. Final 164 focused tests, full core (482 renderer tests), all 60 browser journeys
and Electron packaging passed. Packaged desktop passed 16 cases with the expected visible-only skip.
Phase 2 is ready to commit; source changes are frozen and documentation/diff checks passed.

Phase 3 planned groups under assistant: scenarios (six scenario/input/context/expectation/catalog
files), runtime (six runtime/engine/fixture/runner/baseline files), faults (three injection/fault files),
observation (five result/discovery/tool-call/model observer/output inspection files), grading (two
assertion/leakage files). Preserve package export keys while repointing source/default paths.
The package-wide assistant/editorial workflow suite may move to tests/integration with a descriptive
name; keep its cases and helpers intact. Inspect fingerprints and product evidence before committing.
The prepared 23-file map is `warplyn-evaluation-relocations.json` in the OS temporary directory.
Generate patches only after the renderer commit, using `warplyn-prepare-relocations.mjs` with an
output directory, then apply them through apply_patch. Regenerate product inventories after updates.
