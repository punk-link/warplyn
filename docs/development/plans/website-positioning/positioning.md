# Website positioning specification

Status: Sol specification complete, website implementation remains for Luna. Prepared 2026-12-02 against the current working tree. This folder is an active handoff, not published user documentation.

Source: [agreed workshops and split of responsibilities](https://chatgpt.com/share/6b108c2e-4b68-83e9-bf77-d7bc91dd22bb). This delivers Part I, stages 1 through 5. Luna's implementation, localization, and the subsequent independent review remain separate work.

## Decisions

| Component | Decision |
| --- | --- |
| Category | Writing workspace, with optional AI assistance stated in supporting copy |
| Specialization | Personal editorial workspace |
| Primary audience | Independent Authors who regularly develop substantial writing |
| Other suitable work | Essays, technical Articles, fiction, and linked translations |
| Main alternative | An editor alongside a general AI chat |
| Core job | Develop and revise your writing with AI help while retaining control of the result |
| Differentiated value | Reviewable changes and a reusable editorial process in the same workspace as the writing and history |
| Recurring value | Reuse style guidance and editorial procedures across Articles, with passage guidance attached to the text |
| Supporting reasons | Local storage, open source, and choice among supported providers and models |
| Boundaries | Individual writing workflow, advisory checks, Author-controlled publication, Markdown-oriented formatting |

The workshop's proposed category, "AI-assisted writing workspace", is expressed through the established category plus optional AI supporting copy. The [positioning guide](../../guides/product-positioning.md) retains the category, motto, and Editorial Assistant name. This resolves the wording difference without changing the agreed direction.

Audience and adoption benefits are positioning hypotheses, not evidence from customer interviews. Do not publish claims of proven time savings, superior writing quality, or unique features competitors cannot provide.

## Message hierarchy

1. Improve your own writing and keep the decisions.
2. Recognize the repeated copying, instruction writing, comparison, and version keeping involved in editor-plus-chat work.
3. See a concrete revision and its review in one workspace.
4. See how saved guidance helps with the next Article.
5. Understand local storage, provider processing, costs, and setup.

The landing adopts the workshop's clearer first-screen direction: "A writing app with a personal AI editor" and "Better writing. Still yours." The old "Your writing. Your voice. Your agent." line is retired because "agent" assumes familiarity with the product and AI terminology. Keep the six capability groups, show the product through an editorial comparison, and use varied type and compact visual sections instead of long uniform copy.

## Terminology

| Term | Meaning and copy rule |
| --- | --- |
| Article | A piece of Author writing, including an essay, chapter, or technical explanation |
| Draft | Mutable working text with recovery checkpoints |
| Revision | Saved history; acceptance and restoration append history |
| Proposal | Generated wording awaiting review; decisions take effect through Apply |
| Finding | Advice with evidence and uncertainty, not an automatic correction |
| Editorial Assistant | Named in-product assistant; use consistently |
| Style Profile | Reusable guidance derived from selected writing samples and explicit rules |
| Skills | Reusable editorial instruction packages, not permission grants |
| Editor notes | Saved passage guidance, separate from exported prose; use this UI capitalization |
| Provider | Service receiving explicit AI requests; its account, API access, policies, and rates apply |

Use the [UI terminology reference](../../i18n/ui-terminology.md) for controls and each locale's equivalent. Italicize domain terms in help prose. Avoid internal names such as capability IDs in customer copy.

## Existing content audit

| Owner | Keep | Gap addressed by specification |
| --- | --- | --- |
| `site/index.html`, `site/landing-locales/en.json` | Motto, River essay, real screenshot, six operations, privacy and provider sections | Explicit editor-plus-chat problem, repeat use, personalization, audience, short start route |
| `site/plans.html`, `site/plans-locales/en.json` | Free-feature and MIT commitments, external billing, existing FAQ subjects | Grouped free capabilities, API explanation, chat subscription caveat, AI-free route |
| `site/user-docs/index.md` | Existing guide destinations and reference access | Task-based entry and first-result route |
| Existing revision, profile, Skills, notes, provider and recovery guides | Detailed instructions, warnings, screenshots | Connect them in an order a new Author can follow |

Deliverable map: [landing copy](landing-spec.md), [Plans copy](plans-spec.md), [documentation copy and routes](documentation-spec.md), [claim evidence and conflicts](claims-register.md), [acceptance criteria](acceptance-criteria.md), [Luna execution handoff](luna-handoff.md).
