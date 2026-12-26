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
Commit this phase before renderer changes. Temporary relocation tooling is in the OS temp directory:
`warplyn-prepare-relocations.mjs`; it emits apply_patch files and does not mutate source itself.
