# Public-site design

Read this guide before changing the landing or Plans page structure, typography, color, interactions, or motion. The [product positioning guide](../guides/product-positioning.md) owns product wording; the [UI foundation](design-system.md) owns shared visual roles and accessibility conventions.

## Purpose

Introduce an open-source, local-first writing workspace to people writing articles, essays, and newsletters. Establish trust through specific writing examples, actual product screenshots, inspectable source, and clear setup expectations.

AI is prominent across Warplyn's tools. Show the Editorial Assistant participating in writing and revision while keeping the Article and the Author's decisions central. Avoid presenting Warplyn as a generic chat assistant or suggesting that writing without a model represents the full experience.

Explain that AI tools require selecting a supported provider and entering an API key. Separate provider charges from Warplyn's pricing. Distinguish local Article storage from context sent to the chosen provider for an explicit operation.

Make interface languages discoverable near the landing download action: name the current page's language and ten more languages, with a native disclosure listing their native names. Include the same claim on Plans. Reuse the FAQ's plus/minus disclosure, focus, hover, and animation treatment rather than a browser-default triangle. Distinguish interface language from Article language. Verify the claim against installed application catalogs when support changes.

Show capabilities available today. Do not use planned features as download evidence or make development status the page's main message.

## Composition

Give each section a specific job and a composition suited to its content. Avoid repeating a left-aligned heading and paragraph stack throughout the page.

The landing page follows this sequence:

1. A short introduction, the agreed motto, download actions, and the API-key expectation.
2. An actual desktop screenshot directly beneath the hero, with its top visible in the first desktop viewport. Keep a single screenshot rather than repeating it in the capabilities section.
3. A readable, labeled editorial example using “The River at Dusk.”
4. The broader capabilities.
5. Local ownership and AI data handling, with the headline beside its explanation.
6. A centered model-choice section with an open row of provider names.
7. A large closing statement beside download actions; center this composition on narrow screens.

The essay occupies one substantial section. Retain the original revision story: the Author's draft and request, an Assistant proposal that clarifies the argument but loses distinctive wording, the Author's assessment and follow-up, and the Assistant's revised proposal. Clearly label who wrote each passage and who is speaking; never place an Author's request beneath an Assistant label. Keep the Author's sentence about city spaces visibly present in the original draft so its reuse in a proposal does not imply the Assistant invented it. Acceptance remains the Author's decision. Keep the example visible in reading order without clicks, playback, simulated typing, or guided sequences.

Use restrained highlights to connect the examples: mark the moved sentence consistently in the draft and both proposals, and mark restored imagery in the revised proposal. Provide a localized key. Distinguish moved and restored text through dashed and solid underlines as well as color; preserve the exact words and punctuation.

The screenshot is product evidence. Use an actual capture without an invented window frame, preserve its proportions, provide descriptive alternative text, and allow enlargement. Distinguish explanatory examples from actual interface captures.

For capabilities, borrow bento's hierarchy rather than its container styling:

- Revision has the largest area and a small, visible before-and-after example.
- Drafting supports revision in a narrower area.
- Fact-checking and translation form a paired row.
- History and publishing use compact horizontal rows underneath.

Use varied proportions and emphasis. Rounding six equal boxes does not establish hierarchy. Prefer open backgrounds, whitespace, and thin rules over repeated enclosed cards. Preserve logical source and keyboard order when changing the grid; stack naturally on mobile.

Vary the supporting sections by their reader question too. Center the workflow problem statement. Place the editorial example's introduction beside its title, and do the same for the capability introduction before the screenshot. Personal guidance uses a narrow introduction beside stacked tool examples, with each sample beside its own explanation rather than in a separate repeated row. Audience fit has a centered introduction and an open two-column list. Workflow alternatives use full-width comparison rows with names beside explanations. Keep privacy's split explanation and the centered provider names. Plans closes with a centered download composition, distinct from the landing's setup steps.

Plans uses the same visual language with its own composition: a bold introduction, a larger free-offering area beside the provider-cost explanation, a centered FAQ heading, and a closing download section. Preserve pricing, licensing, provider-cost distinctions, and all FAQ answers when restyling.

## Typography and color

Use a bold literary masthead above quieter reading text. Keep the established serif and sans-serif roles instead of adding fonts for decoration.

| Role | Rule |
| --- | --- |
| Main title | Heavy, upright serif with compact leading and deliberate line breaks. Color the entire title in dark brand teal. |
| Landing motto | Retain the agreed wording. Give each sentence its own line; do not single out “Your agent” with italic or accent styling. |
| Section headings | Heavy ink-colored serif, shorter and smaller than the masthead. |
| Essay passages | Regular-weight serif with comfortable line length and leading. |
| Labels and annotations | Crisp sans serif with restrained letter spacing; avoid tiny, widely spaced labels. |
| Body and controls | Readable sans serif, including supporting copy on mobile. |
| Decorative background title | An oversized, light-weight “Warplyn” wordmark behind the closing sections on Landing and Plans. Keep it faint, static, non-interactive, clipped within the section, and hidden from assistive technology. Foreground copy retains normal size and full contrast. |

Current sizing references are 64–104px for the desktop landing masthead, 40–64px on narrow screens, approximately 34–52px for major section headings, and 20–24px for the essay. These are tuning values, not dimensions to force onto translations.

Use shared color tokens. The title uses the dark brand role, currently `--color-brand-hover`, rather than a new teal value. Keep body text in ink or readable muted colors. Reserve diff colors for actual additions and removals. Verify contrast whenever a color changes.

## Links, buttons, and disclosure

Download buttons share visible hover and keyboard-focus feedback: darken and lift slightly, then settle on activation. Keep focus outlines. Disable movement when reduced motion is requested.

Standalone secondary actions, including feature links, source links, and footer links, reveal a consistent underline on hover and keyboard focus. Links within prose, such as FAQ answers, retain visible underlines so they remain identifiable in a sentence. Navigation keeps its active-page or active-section indicator.

Standalone actions in the page body share dark brand text, 16px sans-serif type, a 600 weight, and no decorative arrows. Use the shared interaction styles rather than section-specific link typography. Group adjacent actions with a wrapping gap so they never read as one link. Footer and navigation links retain their own hierarchy.

Use native `details` and `summary` for the FAQ. Animate expansion and collapse where supported, fade the answer, and rotate the plus into a minus. Distinguish hover, keyboard focus, and the open state with the soft brand background and a restrained edge highlight. Unsupported browsers retain native toggling. Reduced motion uses an immediate state change.

## Motion and screenshot enlargement

Motion can be noticeable, but must not control the reader's pace. Do not add scroll hijacking, pinned walkthroughs, required playback, parallax, perspective tilt, or moving typography that obstructs reading.

The product screenshot uses a reversible scroll-driven entrance, not a timed animation triggered once:

- Grow from 82% to full size, rise from an 80px offset, and increase opacity from 0.55 to 1 while entering the viewport.
- Spread the change across enough scrolling to be noticeable while the image is visible. A 95%–100% scale change was too subtle.
- Prefer the native view timeline. Use the existing JavaScript fallback when native support is absent, preserving normal scrolling.
- Keep a visible static image when animation is unavailable and an unanimated image for reduced motion.
- Indicate enlargement on hover and keyboard focus through the border and a restrained shadow.

Enlargement uses a native modal dialog with a short opening transition, a localized visible close button, Escape dismissal, and focus restoration to the screenshot link. Allow panning on small screens. Preserve the original full-image link when JavaScript or dialog support is unavailable.

The numeric motion values are the current baseline. Adjust them through visual review and browser checks, not merely a computed-style assertion. Check early, middle, completed, and reversed scroll states, plus the fallback path.

## Implementation ownership

| Concern | Owner |
| --- | --- |
| Page structure | [landing template](../../../site/index.html), [Plans template](../../../site/plans.html) |
| Shared base styles and tokens | [site styles](../../../site/styles.css), [site tokens](../../../site/tokens.css) |
| Landing typography and essay | [editorial styles](../../../site/landing-editorial.css), [example highlights](../../../site/river-highlights.css) |
| Capability hierarchy | [capability styles](../../../site/landing-capabilities.css) |
| Personal guidance, audience fit, and workflow comparison | [supporting-section styles](../../../site/landing-sections.css) |
| Privacy, providers, and closing layout | [closing styles](../../../site/landing-closing.css) |
| Shared decorative closing title | [wordmark styles](../../../site/closing-wordmark.css) |
| Shared link and button feedback | [interaction styles](../../../site/landing-interactions.css) |
| Screenshot motion and enlargement | [screenshot styles](../../../site/workspace-screenshot.css), [screenshot behavior](../../../site/workspace-screenshot.mjs) |
| Plans composition | [Plans styles](../../../site/plans-editorial.css) |
| FAQ and interface-language disclosure | [shared disclosure styles](../../../site/site-disclosure.css) |
| Localized content | [landing catalogs](../../../site/landing-locales), [Plans catalogs](../../../site/plans-locales), [localizer](../../../site/localize-landing-page.mjs) |

Scope page-specific styles to their page. Reuse shared interaction rules across Landing and Plans. Keep the site statically deployable; the example must not call a model or require a backend. Introduce no dependency solely for a small effect.

## Updating and reviewing

1. Identify the section's reader question, evidence, and next action before changing its layout. Preserve capabilities, download destinations, locale navigation, and analytics boundaries. Follow the agent guide's product-impact and canonical-record requirements.
2. Update all installed catalogs for new visible or accessible copy. Do not ship untranslated English into a localized page. Translation completeness does not replace native-language review.
3. Inspect desktop and mobile captures. Check all eleven locales for overflow, clipped text, logical ordering, and readable controls, including 320px widths and intermediate layouts.
4. Exercise pointer and keyboard states, disclosure opening and closing, enlargement and focus restoration, reduced motion, and relevant unsupported-feature or no-script fallbacks. Verify animation visually and through measured intermediate states.
5. Follow the [testing guide](../guides/testing.md) for applicable gates. Site checks include `npm run build:site`, `npm run check:site`, and the focused localization and screenshot tests under `scripts/`. Report applicable core, browser, and desktop results separately, including checks not run.

Trend articles are inspiration, not requirements. Adopt an effect only when it helps the composition or makes the product easier to understand. Do not recreate a generic template by combining fashionable type, cards, badges, and animation.
