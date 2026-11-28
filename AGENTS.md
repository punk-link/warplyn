# Warplyn agent guide

Warplyn is a local-first writing workspace with an Editorial Assistant. The Author controls accepted changes and publication. Electron is the primary product; the web app mainly supports development.

For product descriptions, landing copy, mottos, README introductions, or About copy, follow the [product positioning guide](docs/development/guides/product-positioning.md).

## Product decision criteria

Evaluate product, UX, and architecture decisions against these principles:

- Build for Authors who should not need AI infrastructure expertise. Keep setup and everyday use approachable regardless of where the model runs.
- Judge capabilities by their value to Authors and their writing work. Let Authors' needs guide the product's scope; treat current features as examples, never as a closed list of permitted capabilities.
- Keep accepted changes under Author control, with recoverable work and preserved history. Apply the guarantees below.
- Preserve open-source usability and choice among supported providers and models. Make capability limits clear and keep generalized workflows provider-neutral.

For product decisions, identify the Author benefit and any tradeoff against these principles.

## Working on a change

1. Use the user request as the scope. Check the implementation and read the references for the affected area below.
2. When changing existing product behavior or its owner paths, run `npm run product:impact -- <affected paths>`. Preserve matched implemented capabilities unless the request changes them. Update `product-model/areas` only when capability, status, contract, persistence, or visible behavior changes.
3. For broad discovery or multi-step coding, use the [agent-work guide](docs/development/guides/context-efficient-agent-work.md). For code structure, use the [refactoring skill](.codex/skills/refactoring/SKILL.md).
4. Before pushing or handing off a change, follow the [testing guide](docs/development/guides/testing.md) to select and run core, browser, and desktop gates. UI changes require browser journeys; Electron integration changes require desktop journeys after packaging. Report each applicable gate separately, including failures and checks not run.

Do not delete, disable, weaken, or bypass an existing lint rule or static check without direct user approval. When a rule blocks a change because of pre-existing violations, keep enforcement for changed code and handle the baseline without removing the rule.

## Plans and delegation

Follow the [planning and delegation guidance](docs/development/guides/context-efficient-agent-work.md#plans-and-delegation) when creating or implementing a durable plan, or coordinating requested agents.

## Read for the affected area

| Change | Reference |
| --- | --- |
| Server layers, composition, or Electron integration | [ADR-001](docs/development/architecture/adr-001-three-layer-server-and-electron.md) |
| Shared contracts | [ADR-002](docs/development/architecture/adr-002-shared-contract-organization.md) |
| Renderer ownership and imports | [ADR-003](docs/development/architecture/adr-003-web-feature-oriented-react-architecture.md) |
| Diagnostics | [ADR-004](docs/development/architecture/adr-004-local-diagnostics.md) |
| Article, Draft, Revision, Proposal, Finding, or translation state | [ADR-005](docs/development/architecture/adr-005-article-state-and-consistency.md) |
| SQLite, migrations, backups, or recovery | [ADR-006](docs/development/architecture/adr-006-sqlite-lifecycle-and-recovery.md) |
| AI generation, streaming, or provider storage | [ADR-007](docs/development/architecture/adr-007-completion-gated-editorial-engine.md) |
| HTTP, IPC, preload, or privileged access | [ADR-008](docs/development/architecture/adr-008-loopback-service-trust-boundary.md) |
| Native Settings, credentials, restore, or data relocation | [ADR-009](docs/development/architecture/adr-009-native-settings-credentials-and-data-switching.md) |
| Updates, packaging, or release automation | [ADR-010](docs/development/architecture/adr-010-author-controlled-preview-updates.md) and [release guide](docs/development/guides/mvp-release-and-recovery.md) |
| Assistant Skills, capabilities, routing, or tool execution | [ADR-011](docs/development/architecture/adr-011-assistant-skills-and-bounded-capabilities.md) |
| Workspace or Settings focus-area navigation | [ADR-012](docs/development/architecture/adr-012-workspace-keyboard-focus-areas.md) |
| UI layout, controls, or interaction states | [Design system](docs/development/ui/design-system.md) |
| Landing or Plans structure, typography, color, interactions, or motion | [Public-site design](docs/development/ui/public-site-design.md) |
| Naming or renaming UI controls in copy or documentation | [UI terminology](docs/development/i18n/ui-terminology.md) |
| Visible copy, accessible names, or locale formatting | [Internationalization](docs/development/guides/internationalization.md) |

## Documentation ownership

Never use `README.md` to store development documentation or agent notes. Put development documentation in `docs/development`, following the ownership rules below.

[README.md](README.md) covers setup. The [glossary](site/user-docs/glossary.md), `packages/shared`, and the product model define domain terms. Use **Article** for author content; reserve `document` for browser DOM APIs.

Keep `docs/development/plans` for active work. Move lasting decisions from completed plans into an ADR or guide, then delete the plan. Generated product inventories are read-only; update `product-model/areas` and regenerate them.

ADRs own architecture; guides own procedures; plans describe remaining work. Verify implementation and product records before claiming a plan or ADR is fully implemented. Resolve mismatches within the request's scope.

## Always preserve

- The author explicitly approves generated content. Acceptance or restoration appends an immutable Revision; history is never rewritten.
- A Draft checkpoint is mutable recovery state tied to a base Revision. Revision-bound Proposals and Findings become stale when the current Revision changes.
- Articles and translations remain independently recoverable. Fact-check Findings remain advisory, sourced, and uncertain where appropriate.
- Send only the minimum private context required for an explicit operation. Persist generated output only after valid completion.
- Run all App Model generations in the background. Keep editing, navigation, and independent persistence responsive; follow [ADR-007](docs/development/architecture/adr-007-completion-gated-editorial-engine.md) for completion, cancellation, and dependent-action safeguards.
- Every Author-facing error names what failed and gives a useful next step without exposing implementation details, raw errors, or private data.
- Preserve claims, numbers, URLs, code, technical terms, and author voice. Publishing limits remain guidance; Skladno does not publish directly.

## Boundaries

Keep renderer-safe contracts in `packages/shared`, privileged work in `packages/server`, UI in `packages/web`, and Electron bridges narrow and context-isolated. The renderer uses the application client and receives no credentials or direct database or filesystem access.

OpenAI is one potential provider. Use provider-neutral names for generalized concepts and identifiers; reserve `openai` for OpenAI-specific code (for example, do not name a provider-neutral identifier `io.github.kirillta.skladno.openai`).

Validate transport and process boundaries. Keep credentials, private content, databases, raw provider errors, and full Article bodies out of commits and diagnostics. Expanding network, persistence, permissions, or provider-side storage requires explicit scope.

## Handoff

- Before creating a GitHub issue, check whether an existing issue covers it. Assign new issues to a milestone.
- Report checks run and remaining manual verification.
