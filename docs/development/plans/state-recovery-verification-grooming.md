# State, recovery and verification grooming

User authorizes all three phases, separate commits between them, then stopping. Base 031e5ab4;
working tree initially clean. No delegation authorized. Use refactoring skill and verification guide.

1. Group renderer workspace state by request/stream/history/selection, proposal review/acceptance/
   recovery, and Article lifecycle/cache/attention/files. Clarify the two ProposalState names by their
   domain roles. Mirror test ownership, update imports, mocks, product records and generated docs.
   Verify core, browser, packaged desktop; commit.
2. Group Settings backup contracts, directory access, bundle conversion and execution under a recovery
   owner, leaving screen composition at the root. Update tests/evidence/docs; verify and commit.
3. Consolidate shared local verification command definitions and separate Windows PR verification
   from release publication in CI. Preserve every gate, required job identity where needed, platform
   ordering and publication permissions. Test synthetic orchestration without publishing; commit.

Temporary relocation tooling from the earlier task is in the OS temp directory as
warplyn-prepare-relocations.mjs. It emits apply_patch files from a JSON move map, updates module and
mock paths and direct repository references, and preserves old package exports through target updates.
Stage moves before changed-line checks so Git recognizes renames; do not disable or weaken checks.
Regenerate product inventories, preserve historical claims, and remove this plan after completion.

Phase 1 implementation is complete: 60 relocations plus a three-way split of the mixed proposal
helper. Status aliases renamed semantically using TypeScript rename locations (AssistantRequestStatus,
EditorialRequestStatus, AssistantStateSetter). Typecheck, lint, zero complexity/size reviews and 33
focused state tests passed. Product records/inventories and historical test links updated. Full core,
60 browser journeys, Electron packaging and 16 desktop journeys passed (one visible-only skip).
Documentation and diff checks passed; commit this phase now. Temporary maps/patches use the warplyn-state
prefix; proposal split generator is warplyn-split-proposal-state.mjs in the OS temp directory.

For phase 3, both electron-windows.yml and electron-linux.yml combine PR verification with release
jobs. Extract their PR jobs into a desktop verification workflow while retaining job IDs verify-windows
and verify-linux, their full step lists, publication permissions and the release workflow call path.
Unify local lint/core descriptors through one catalog; lint must retain fail-fast sequencing and core
must retain independent static checks before tests. No publishing or remote workflow dispatch.
Prepared metadata in the OS temp directory: warplyn-verification-catalog-baseline.json captures all
15 core checks, two test steps and eight lint checks; warplyn-desktop-workflow-baseline.json captures
both workflow documents for exact job comparisons. Settings move map is
warplyn-settings-recovery-relocations.json (nine source files and two focused tests).

Phase 1 committed as c6e21396. Phase 2 implementation complete: backup code is under
settings/recovery/backups and Skill recovery state under settings/recovery/skills; visible controls
stay in settings/components/recovery and root Settings composition remains. Tests and product owners
were relocated and inventories regenerated. Typecheck, nine focused tests and zero complexity/size
reviews passed. One overlong moved import was wrapped. Full core, 60 browser journeys, Electron
packaging and documentation checks passed. All 16 desktop journeys passed, with the expected one
visible-only spelling skip. Commit phase 2 before verification/CI source edits.
