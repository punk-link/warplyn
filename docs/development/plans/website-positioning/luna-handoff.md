# Luna handoff

## Current checkpoint for Sol

The English implementation is ready for independent local review. First inspect only the rendered landing page, Plans and docs index. Answer the [seven visitor questions](acceptance-criteria.md#independent-positioning-review) and record gaps and corrections before reading the specifications.

## Read in order

1. [Positioning](positioning.md) and [standing wording](../../guides/product-positioning.md).
2. [Claim limits C01–C18](claims-register.md). Report contradictions by ID with source evidence. Use bounded wording and resolve material conflicts before publication.
3. [Landing L01–L08](landing-spec.md), [Plans P01–P05](plans-spec.md) and [help D01–D05](documentation-spec.md).
4. [Acceptance and verification](acceptance-criteria.md).

## Owners and dependency order

| Stage | Owner files | Deliverable and check |
| --- | --- | --- |
| English landing | `site/index.html`, `site/landing-locales/en.json`, affected `site/landing-*.css` | L01–L08, existing visual language and anchors preserved |
| English Plans | `site/plans.html`, `site/plans-locales/en.json`, `site/plans-editorial.css` if needed | P01–P05, $0 and provider billing understood together |
| English docs | `site/user-docs/index.md`, three new pages, existing-guide additions in D05 | D01–D05, working first-session and recurring-use routes |
| Navigation and metadata | `site/user-docs/.vitepress/config.mts`, `locales.mjs` as needed, `site/public/sitemap.xml`, page metadata | All links, ordering, public URL and metadata checks |
| English review | Locally rendered English pages | Independent visitor review before translation finalization |
| Localization | Existing `landing-locales`, `plans-locales`, locale help trees and indexes | All eleven languages complete, paths localized, layouts checked |
| Final validation | Relevant existing checks and journeys | Acceptance mapping with evidence and explicit omissions |

Work sequentially with one owner per shared file. Preserve existing URLs, localization pipeline, styles, disclosures and relevant help screenshots. Add only the three D02–D04 routes. Keep the static technical proposal on Landing. Exclude the River screenshot, new demo animations, backend and desktop changes.

After corrections translate the changes for all ten remaining locales. Keep catalog checks enabled. Remove temporary review workarounds. Never publish partial translations or English substitutes.

## Measurement boundary

Preserve [website events and consent](../../guides/website-measurement.md). No new tracking. Page views and release clicks cannot establish explanation engagement, installation, startup, first proposal, useful results or conversion gains. Verify application measurement separately before making claims.

## Final report required from Luna

Map L/P/D/C requirements to files. Report site, core, browser and desktop checks separately, plus visual and keyboard observations, translation coverage, review limits and unresolved findings. Follow the [plan closeout procedure](../../guides/context-efficient-agent-work.md#plans-and-delegation).
