# Luna handoff

Sol's specification phase is complete. Luna has implemented the English landing page, Plans page, and documentation routes for local review. The current stopping point is Sol's independent positioning review. Localization and final release validation follow any review corrections.

## Current checkpoint for Sol

The English implementation is available in `site/index.html`, `site/plans.html`, their English catalogs, `site/user-docs`, VitePress navigation, and `site/public/sitemap.xml`. The scope maps to L01–L08, P01–P05, D01–D05, and claim limits C01–C18.

This is an English-only local checkpoint. The other ten landing and Plans catalogs and localized guide trees have not been updated. Do not publish this as a complete multilingual change. The landing renderer and site build require all installed catalog messages, so keep those checks enabled and continue with real translations after Sol's review and corrections.

Sol's review should read only the implemented English landing page, Plans page, and docs index first, then answer the seven visitor questions in [Acceptance and verification](acceptance-criteria.md#independent-positioning-review). Record concrete gaps and corrections before localization begins.

## Read in order

1. [Positioning decisions and audit](positioning.md).
2. [Claim evidence and resolved conflicts](claims-register.md).
3. [Landing copy](landing-spec.md), [Plans copy](plans-spec.md), and [documentation routes and full English copy](documentation-spec.md).
4. [Acceptance and verification](acceptance-criteria.md).

The standing [positioning guide](../../guides/product-positioning.md) records the updated motto, audience, main alternative, and recurring value. Use the revised hero and technical-article example in [Landing copy](landing-spec.md). This folder owns remaining implementation work. After completion, retain lasting decisions in guides/ADRs and delete the completed plan under repository policy.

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

Reuse the existing localization pipeline, token styles, page compositions, disclosures, and actual screenshots where they match the help topic. The landing page uses the static technical proposal and no River screenshot. Avoid extra demo animations or a backend. Do not change the desktop app. Keep all current public URLs; three additive guide routes are specified in D02–D04.

The build emits every landing locale and rejects missing catalog messages. Plan the English review as a local checkpoint, with incomplete localization explicitly reported until completed. Keep checks enabled. Do not publish a partial locale set or fill other languages with English. If a temporary development-only review approach is needed, keep it out of the final diff and restore the normal full-build validation before handoff.

Implement sequentially with one owner per shared file. This handoff does not request parallel agents. If source behavior contradicts a claim, report its ID and evidence, use the bounded wording in the register where applicable, and resolve material new conflicts before publication.

## Measurement boundary

The audited `site/website-analytics.mjs` captures `$pageview` and `download_clicked` when analytics is allowed and configured. Download clicks identify a page section through `buttonLocation`. Keep those events and their consent behavior intact. They establish a page view or release-link click, not installation or useful editorial work.

No dedicated explanation-explored or first-editorial-result event was established in this audit. Page views may indicate Plans/docs visits where the deployed analytics integration records them, but do not establish an attributable full funnel. App startup, first proposal, and first useful result require a separate application-analytics audit before claiming measurement. Do not add tracking to close these gaps in this task.

## Final report required from Luna

Provide an L/P/D/C requirement-to-file mapping, site/core/browser/desktop outcomes separately, visual and keyboard observations, localization completeness and review limits, and unresolved findings. English review is an intermediate checkpoint; final completion requires the applicable checks and complete real translations. Do not claim conversion improvement without user evidence.

## Sol validation

This phase changes development documentation only. Validate local specification links and source owners, check command names against `package.json`, and run `git diff --check`. Application core/browser/desktop and public-site build gates do not validate a specification-only change and are reserved for the implementation phase. The claim register records the limits of source-only verification.
