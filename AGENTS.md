# Warplyn

Local-first writing workspace. Electron is primary. Web supports development.

## Workflow

1. Scope work to the request. Inspect the implementation and read matching references below. For broad discovery, multi-step coding, durable plans or delegation, use the [agent guide](docs/development/guides/workflow/context-efficient-agent-work.md). For code structure, use [refactoring](.codex/skills/refactoring/SKILL.md).
2. Changing behavior or moving its owner? Run `npm run product:impact -- <affected paths>`, then `npm run product:lookup -- <IDs>` for relevant records or repeat impact with `--full`. Preserve implemented behavior unless explicitly changed. Update `product-model/areas` for capability, status, contract, persistence or visible changes. Regenerate inventories, never hand-edit them.
3. Before push or handoff, run applicable [testing gates](docs/development/guides/testing/verification.md). UI requires browser journeys and Electron integration requires desktop journeys after packaging. Report each gate separately, including failures, skips and remaining manual checks.

Keep lint and static checks enforced on changed code despite legacy violations. Removing, weakening, disabling or bypassing checks requires direct user approval.

## Product safeguards

- Explain Author benefit and tradeoffs for product, UX and architecture decisions. Let writing needs guide scope beyond existing features. Keep open-source setup and use accessible without AI expertise. Preserve model and provider choice, explain limits and keep general workflows and identifiers provider-neutral.
- Authors approve generated content and control publication. Publishing limits are advisory. Never publish directly. Preserve voice, claims, numbers, URLs, code and technical terms.
- Acceptance and restoration append immutable Revisions. Draft checkpoints are mutable recovery state tied to a base Revision. When the current Revision changes, Proposals and Findings tied to the previous Revision become stale. Keep Articles and translations independently recoverable. Fact-check Findings are advisory, sourced and explicit about uncertainty.
- Run App Model generations in the background. Keep editing, navigation and independent saves responsive. Gate dependent actions on validation and persist output only after valid completion. Follow ADR-007 for cancellation and completion.
- Send minimal private context for explicit operations only. Expanding network access, persistence, permissions or provider storage requires explicit scope. Exclude credentials, private content, full Article bodies, databases and raw provider errors from commits and diagnostics. Author errors explain failure and next steps without internals, raw errors or private data.
- Under `packages/`, keep renderer-safe contracts in `shared`, privileged work in `server` and UI in `web`. Validate transport and process boundaries. Keep Electron bridges narrow and context-isolated. Renderer uses the application client without credentials or direct filesystem or database access.

## References

Open matching `docs/development/architecture/adr-NNN-*.md` files by number.

- 001 server layers, composition, Electron integration · 002 shared contracts · 003 renderer ownership and imports · 004 diagnostics
- 005 Article, Draft, Revision, Proposal, Finding and translation state · 006 SQLite, migrations, backups and recovery
- 007 generation, streaming and provider storage · 008 HTTP, IPC, preload and privileged access · 009 native Settings, credentials, restore and data relocation
- 010 updates, packaging and release automation, plus [release guide](docs/development/guides/desktop/desktop-release-and-recovery-runbook.md)
- 011 Assistant Skills, capabilities, routing and tools · 012 Workspace and Settings focus navigation · 013 conversation compaction (proposed)
- 014 server AI and feature boundaries · 015 instruction assets · 016 bounded model execution and recovery · 017 AI evaluation

- UI layout, controls and states — [design system](docs/development/ui/design-system.md)
- Landing and Plans — [public-site design](docs/development/ui/public-site-design.md)
- Control names in UI or docs — [terminology](docs/development/i18n/ui-terminology.md)
- Visible copy, accessible names and locale formatting — [internationalization](docs/development/i18n/internationalization.md)
- Product descriptions, landing copy, mottos, README intros and About — [positioning](docs/development/guides/product/product-positioning.md)

## Maintenance

Keep root instructions limited to shared rules and task triggers. Put development material in `docs/development` under architecture decisions, procedural guides or active plans. Reserve README for setup. Use **Article** for Author content and `document` for DOM APIs. Check the [glossary](site/user-docs/glossary.md), shared contracts and product model.

Before filing GitHub issues, check for duplicates and assign new issues to a milestone.
