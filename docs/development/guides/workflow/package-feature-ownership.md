# Feature responsibilities across packages

Each package keeps its architecture and divides mixed feature folders by responsibility. Inspect all
packages during structural cleanup; one well-organized example does not establish coverage elsewhere.
Keep role groups within the owning feature or workflow, not in package-wide miscellaneous buckets.

| Package | Responsibility groups |
| --- | --- |
| Server | Services, injected ports, entities, errors, results, requests and events within application owners |
| Shared | Canonical entities, transport contracts, events, validation and pure policies within feature owners |
| Electron | Privileged adapters, injected ports, contracts, validation, backup and restore execution, update networking and recovery |
| Web | Components, hooks, contracts, errors and results within screens, feature views and state workflows |
| AI evaluation | Scenario definitions and contracts, execution, observation, grading and results |

These are responsibilities, not mandatory empty directories. A cohesive protocol, facade or framework
entry may remain at its established path. Keep private support with its implementation or workflow.
Do not classify every interface as an entity or every file with methods as an application service.
Canonical Article, Draft and Revision definitions belong to shared feature `entities` directories;
their protocol modules retain public type exports. Conflict errors have separate owners. Shared root
exports and evaluation package export keys remain stable while their internal targets change.

Renderer component collections already have a component owner. Keep their hooks and contracts distinct
when mixed, without introducing redundant component folders inside every component collection. Feature
views and browser backup coordinators separate their components from state and browser integration.
See [renderer ownership](renderer-code-ownership.md) and
[evaluation ownership](../ai/evaluation-code-ownership.md) for workflow boundaries.

Electron main and preload entry points remain stable. Port files contain injected behavior rather than
filesystem implementations; backup manifests belong to backup execution, metadata validation to
validation, and telemetry configuration readers to configuration. Keep locale tables, runtime assets,
module-relative resources and packaging entry paths valid after moves.

Mirror focused tests under their owners, update mocks, exports, fingerprints, product evidence and
documentation, and audit recursive discovery. Apply the [verification gates](../testing/verification.md):
production builds and core, browser for renderer changes, then packaged desktop for Electron changes.
