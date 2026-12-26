# Development documentation

## Procedures

- [Development setup](guides/workflow/development-setup.md) and [agent workflow](guides/workflow/context-efficient-agent-work.md).
- [Testing gates](guides/testing/verification.md), [accessibility walkthrough](guides/testing/accessibility-release-walkthrough.md),
  [Article alternatives acceptance](guides/testing/article-alternatives-acceptance.md) and
  [technical terminology acceptance](guides/testing/technical-terminology-acceptance.md).
- [Desktop release and recovery](guides/desktop/desktop-release-and-recovery-runbook.md).
- [Assistant evaluation](guides/ai/assistant-evaluation.md).
- [Application result handling](guides/implementation/application-results.md).
- [Typography presets](guides/writing/typography-presets.md).
- [Product positioning](guides/product/product-positioning.md) and [website measurement](guides/site/website-measurement.md).

## Decisions and reference

- [Architecture decisions](architecture/): preserve ADR numbers and distinguish proposed decisions from accepted ones.
- [Behavior and policy reference](reference/), including [offline writing](reference/offline-writing.md) and
  the maintained [model-call inventory](reference/model-call-inventory.md).
- [UI design](ui/design-system.md), [Workspace](ui/workspace/), [Settings](ui/settings.md) and [public site](ui/public-site-design.md).
- [Internationalization](i18n/internationalization.md), [locale terminology](i18n/locale-terminology.md), and
  the generated [UI terminology table](i18n/ui-terminology.md).
- [Product inventories](product/feature-inventory.md): generated from [product-model](../../product-model/README.md).
  Regenerate these views; do not edit generated content directly.

## Evidence and remaining work

- [Evidence](evidence/) records observed or maintainer-reported outcomes. Historical results do not establish acceptance of a current build.
  [Desktop release evidence](evidence/desktop/desktop-release-evidence.md),
  [Linux installed acceptance](evidence/desktop/linux-installed-acceptance.md) and
  [accessibility results](evidence/accessibility-results/) retain their original dates and limitations.
- [Audits](audits/) retain analysis and measurements, with links to current owners where available.
- [Active plans](plans/) contain unresolved work. Move lasting decisions into guides or ADRs and delete completed plans.

Put repeatable procedures in guides, current guarantees in reference, and observed outcomes in evidence.
Keep historical measurements and acceptance claims intact when moving documents; rebase navigation links.
