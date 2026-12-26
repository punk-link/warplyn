# Repository tooling

Run commands from the repository root. Public entry points remain in the root `package.json`.

| Directory | Responsibility |
| --- | --- |
| `build` | TypeScript outputs and runtime asset preparation |
| `checks/architecture` | Dependency boundaries and model-call inventory |
| `checks/documentation` | Agent instruction and development documentation validation |
| `checks/source` | Source size, complexity, line length and property checks |
| `checks/style` | ESLint rule tests |
| `desktop` | Electron development startup and Linux packaging |
| `evaluation` | Live and offline execution, reporting, release evidence and provenance |
| `instructions` | Assistant instruction asset commands |
| `localization` | Locale topology and generated UI terminology |
| `product-model` | Product records, queries and generated inventories |
| `release` | Release lifecycle and platform publication |
| `release/notes` | Release notes, with generation, evidence and review workflows |
| `site` | Public-site assets, validation and browser checks |
| `verification` | Core and PR gates, checklists and Git comparisons |
| `workspace` | Disposable workspace artifact cleanup |

Local lint and core checks share `verification/verification-commands.mjs`; their runners retain
fail-fast lint and independent core static-check sequencing. Desktop PR jobs live in
`.github/workflows/desktop-verification.yml`; platform release workflows keep publication ownership.

Keep private support beside its workflow owner. Import shared behavior from its owning directory;
do not add a generic utility directory or a root compatibility wrapper for every moved command.
Script tests stay beside their owners and `npm test` discovers `scripts/**/*.test.mjs` recursively.
Use `node --test <specific-path>` for focused tests. Browser scripts are explicit opt-in commands.

When moving a script, update npm commands, CI workflows, imports, module-relative assets,
test discovery, source fingerprints, release-impact classifiers, product owners and documentation.
Test release automation through its synthetic repositories and mocked commands; running the release
entry point itself can publish changes.

Run `npm run clean -- --dry-run` to preview disposable artifacts, then `npm run clean` to remove them.
Stop development servers, tests and packaging jobs first. Cleanup removes test data, logs, screenshots,
build outputs (including TypeScript build metadata), site assets and generated evaluation reports.
Temporary Impeccable screenshots under `.impeccable/shots` are also removed; its configuration is preserved.
Run the relevant build command again before starting an application from compiled output.
Tracked files, dependencies, application data outside test directories, evaluation budgets, configuration,
manual reviews and unknown evaluation JSON files are preserved. Symlinks and junctions are skipped;
Git metadata and scratch files inside `.git` are never cleaned by this command.
