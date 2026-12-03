# Implementation acceptance criteria

Sol delivers specifications; all implementation boxes remain open for Luna. Use IDs in the implementation report, with owner paths, evidence, and outstanding limitations. Section presence alone does not establish visitor understanding.

## Content and journey

- [ ] L01: Hero uses "A writing app with a personal AI editor" and "Better writing. Still yours.", states optional AI and the Author result, and keeps the platform, provider requirement, costs link, and download action clear.
- [ ] L02: Visitor can name editor-plus-chat as the main alternative and explain the copying, repeated guidance, and version-tracking problem.
- [ ] L03: A technical-article example shows the original claim, the substantive shift in the proposal, the Author's reasoning for choosing it, the explicit Apply action, and the retained prior Revision. It is illustrative and static.
- [ ] L04: All six existing capability groups remain; each explains an Author outcome and links to the relevant guide.
- [ ] L05: A concrete next-Article example shows reusable voice guidance, an editing procedure, and a passage-specific constraint working together. Setup is deliberate; no automatic learning promise.
- [ ] L06: The landing identifies independent Authors who regularly revise substantial writing and gives task examples. Technical writing remains in scope while sourced terminology checks are explicitly limited to IT.
- [ ] L07: Local storage and provider processing are explained together. Provider/model choice has capability, internet, and cost qualifications.
- [ ] L08: Visitor can choose downloading, understanding costs, or starting with a guide. Personalization is optional after the first result.
- [ ] P01–P03: $0 current app offering, existing free-feature/MIT commitments, optional extras, and external AI costs remain distinct. Setup requirements are visible beside the offer.
- [ ] P04: Every specified FAQ answer is present, including all retained existing subjects. No static vendor prices, invented plan, or chat-subscription entitlement claim.
- [ ] P05: Plans offers both AI-free writing and provider setup paths, leading back into Getting Started.
- [ ] D01: Task-based index retains access to every existing guide and reference.
- [ ] D02: First-session guide takes a new Author from installation through a focused request, review, deliberate application, and saved Revision, with an AI-free branch and useful failure/stale-proposal next steps.
- [ ] D03: Personal workflow guide has actionable profile, Skill, and note instructions, with a connected River example and links to existing details.
- [ ] D04: Expectations page explains Article types, formatting/import limits, responsibility, advisory checks, translations, local/provider data, collaboration/sync scope, and publication.
- [ ] D05: Reciprocal links, sidebar, index, previous/next order, sitemap, and localized paths match the specification. Existing URLs and notes anchor continue to work.
- [ ] C01–C18: Every material published claim matches its evidence and caveat. New contradictions are reported, not silently resolved through stronger marketing claims.

## Technical and presentation

- [ ] English page title, descriptions, social metadata, structured data, canonical URLs, and existing alternate-language behavior remain consistent and valid.
- [ ] All eleven existing languages have complete visible copy, metadata, alt text, accessible labels, guide pages, links, and navigation. No English fallback is counted as a translation.
- [ ] Full site build and metadata check pass. Existing links resolve, including root-site links from `/docs/` and all three new guides in each locale.
- [ ] At 320px, an intermediate width, and desktop, reading order, long translations, headings, actions, and actual help-page screenshots remain usable without clipped content or unintended horizontal scrolling.
- [ ] Keyboard navigation, visible focus, disclosure controls, image enlargement, Escape dismissal, and focus restoration work. New links and labels have clear accessible names and sufficient contrast.
- [ ] Reduced motion and existing no-script/fallback behavior remain usable. The technical editorial example requires no click, simulated typing, model request, or playback.
- [ ] Existing download destinations, consent behavior, and analytics events remain. No new tracking or provider calls are introduced.
- [ ] Actual screenshots match their captions and alt text. Illustrations remain distinguishable from actual app captures.
- [ ] No desktop-app behavior, dependencies, pricing commitments, or provider integrations change as part of this website implementation.

## Validation and review gates

Gate 1 is the specification package. Gate 2 is working English content reviewed in a local build. Gate 3 is independent positioning review followed by corrections. Final completion requires real localization and the applicable technical gates. Do not characterize a partial English build as final multilingual validation.

Luna must run `npm run product:impact -- <affected paths>` before changing existing page behavior/owners and preserve matched capabilities. Update canonical product records only where the specified public behavior requires them; regenerate using the existing procedure, never edit generated inventories.

Run focused site localization and screenshot checks selected from `scripts/`, then `npm run build:site`, `npm run check:site`, `npm run verify:core`, and `npm run verify:browser`. For a PR use `npm run verify:pr -- <number>` on the final candidate as the testing guide requires. Report site, core, browser, and desktop separately. Desktop is not applicable if changes remain confined to public site/help; if shared renderer or Electron behavior enters the diff, reassess the required desktop gate rather than assuming exemption.

Record visual and keyboard checks separately from automated checks. Run `git diff --check`. Report failures, checks not run, platform, and translation review limits. Native-language quality cannot be inferred from message-key completeness.

## Independent positioning review

In a separate pass, first read only the implemented landing, Plans, and docs entry page. Record what a new visitor can answer directly, must infer, or cannot find. Then compare with the specifications.

The reviewer must answer all of these:

1. What is the main alternative, what work does it leave to the Author, and why try Warplyn?
2. How do reviewable edits, history, and saved guidance work together?
3. What is the benefit for this Article and the next one? Does personalization require setup?
4. Which Authors and texts fit, and which expectations would the product disappoint?
5. Is this recognizably a writing workspace with optional AI rather than a mass-content generator?
6. What is free, who may charge for AI, what account/API setup is needed, and what works without AI?
7. Can the visitor reach a first editorial result, understand provider data exposure, and identify responsibility for the final publication?

Report each gap with severity, page/block, visitor consequence, and a concrete correction. Passing requires clear visitor answers, not matching keywords.
