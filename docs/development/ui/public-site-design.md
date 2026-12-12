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

1. A compact hero with the agreed motto, product description, download actions, and setup details.
2. An actual desktop screenshot directly beneath the hero, with its top visible in the first desktop viewport. Do not repeat the full workspace capture in the capabilities section; focused detail captures may support specific tools.
3. A centered explanation of the work involved in using an editor alongside general AI chat.
4. A clearly labeled editing example showing an exchange between an Author and the Editorial Assistant.
5. Personal guidance, with a narrow introduction beside stacked tool examples.
6. The broader capabilities, with revision carrying the strongest emphasis.
7. Audience fit, with a centered introduction and a compact two-column list.
8. Workflow comparison, using rows with names beside explanations.
9. Local ownership and AI data handling, with the headline beside its explanation.
10. A centered model-choice section with an open row of provider names.
11. A large closing statement and setup steps beside grouped download actions; center this composition on narrow screens.

Vary composition by reader question, rather than giving every section a heading, paragraph, and equal-width card row. Keep the capability introduction beside its heading. Attach each personal-guidance sample to the tool it demonstrates instead of repeating the tools in a separate example band. Constrain the audience examples, import note, and links to the same measure, currently 800px; keep the introduction centered and the examples and supporting material left-aligned. Emphasize Warplyn's comparison row with the soft brand background, a dark brand heading, and ink body text while keeping the other options readable and their claims fair.

Use space to group related content, not to give every supporting sentence its own emphasis. A colored section already supplies a boundary; do not add a redundant divider immediately before it. The problem section keeps its upper rule but has no lower rule before the tinted editing example.

Plans uses the same visual language with its own composition: a bold introduction, a tinted free-offering area beside the open provider-cost explanation, a separate usage-comparison row, a centered FAQ heading, and a centered closing download section. Keep included features as a compact marked list, with bold inline labels and hanging continuation lines. Keep Download, Start writing, and AI setup together in one wrapping action group. Place one short platform/account note below the complete group; keep interface-language availability in the feature list. Use quiet sentence-case type, not an uppercase section label. The assurance belongs to the download, not in the gap between the introduction and pricing. The closing download and guide links share one action group. Preserve pricing, licensing, provider-cost distinctions, and all FAQ answers when restyling.

Separate feature labels and descriptions through weight rather than turning each item into a miniature section. Retain visible list markers and compact gaps. Do not split the action group with captions or rebuild a stack of supporting notes beneath it; open-source licensing is already explained in the introduction and feature list.

Keep provider and usage-pricing copy brief and benefit-led. Explain model choice, the API-key requirement, and direct provider billing without turning the page into setup instructions. Frame affordable models around everyday writing needs and keep savings conditional rather than guaranteed. Leave credentials, compatibility details, budget controls, and request-cost calculations to the linked documentation. Exact wording belongs in the locale catalogs.

### Hero and product evidence

The hero does not need to fill the viewport. Keep the headline and download action prominent while allowing product evidence to appear below them. Do not restore empty height after tightening supporting copy.

Group the download and “See how it works” actions. Beneath them, keep platform information, the API-key expectation with an inline costs link, and interface languages in one compact group. Avoid separate rules or large gaps between these details. The inline costs link follows the sentence's font and baseline and remains visibly underlined.

The interface-language disclosure retains the shared plus/minus affordance and a minimum 44px summary height. Keep its 16px inline inset so neither the open-state accent nor the focus outline obscures the first letter. Its quieter typography must not remove keyboard focus or the native language names.

The screenshot is product evidence. Use an actual capture without an invented window frame, preserve its natural proportions, provide descriptive alternative text, and allow enlargement. Its caption uses the shared `.fine-print` role, currently 14px muted text with a small gap below the image. Distinguish explanatory examples from actual interface captures.

Use focused captures of Revision History and Editor notes beside the relevant explanation. Capture synthetic example content rather than private writing. These details complement the main workspace capture; they share its enlargement behavior and caption role.

### Editing example

Identify the section as an editing example before the story starts. The example, “Keep the good edit. Reject the rest,” demonstrates accepting a tighter phrase while declining a synonymous word choice as a matter of voice. Both suggestions preserve meaning. Adapt the word choices naturally in each locale. The “River at Dusk” screenshot and the short capability diff are separate evidence.

Present the exchange in chronological source order:

1. The Author's original draft and request, together in the first message.
2. The Editorial Assistant's proposed wording.
3. The Author's response, followed by an explanation of acceptance, Apply, and preserved Revision history.

Name the speaker and stage explicitly. Use quieter, muted speaker labels so they do not compete with the branded section label. Alternate message alignment on desktop to support the exchange; remove the offsets on narrow screens. Keep the complete example visible without clicks, playback, simulated typing, or a live model call.

Leave the original draft unmarked. Show two compact inline diffs, each beside a short Accepted or Rejected sidenote. Use semantic `del` and `ins` for the proposed changes. Do not repeat Original and Suggested sentences or explanatory paragraphs for each edit. Show the final text in its own panel after both decisions. The separate before-and-after capability example retains its deletion and addition markers. Preserve the passages' words and punctuation when adding markup, and localize the markup with the passage.

Keep the example compact: the current heading is 28–36px, quoted passages are 20px serif, and explanations are 16px sans serif. Speaker labels are 12px with moderate weight and no extra tracking. These are supporting labels, not controls. Do not add a narrower paragraph limit inside a message that causes an unexplained early wrap. Present the outcome as normal explanatory text, followed by the same secondary text link used elsewhere, not a primary button.

### Capabilities and closing actions

For capabilities, borrow bento's hierarchy rather than its container styling:

- Revision has the largest area and a small, visible before-and-after example.
- Drafting supports revision in a narrower area.
- Fact-checking and translation form a paired row.
- History and publishing use compact horizontal rows underneath.

Use varied proportions and emphasis. Rounding six equal boxes does not establish hierarchy. Prefer open backgrounds, whitespace, and thin rules over repeated enclosed cards. Preserve logical source and keyboard order when changing the grid; stack naturally on mobile.

Capability icons are quiet visual markers, not another heading level. Use the same stroke treatment and 24px slot, normalize the visible drawing size, and center each icon against the heading's first line. Equal SVG dimensions alone do not guarantee equal apparent height or alignment, especially when headings use different font sizes or wrap.

In the landing's closing section, group Download, Get started, and See what's free in one desktop action row. On narrow screens, place Download above the two secondary links. Keep the open-source note immediately below the group in readable supporting type; avoid a separate paragraph row and large margins that produce a staggered path between actions.

## Typography and color

Use a bold literary masthead above quieter reading text. Keep the established serif and sans-serif roles instead of adding fonts for decoration.

| Role | Rule |
| --- | --- |
| Main title | Heavy, upright serif with compact leading and deliberate line breaks. Color the entire title in dark brand teal. |
| Landing motto | Retain the agreed wording. Give each sentence its own line; do not single out “Your agent” with italic or accent styling. |
| Section headings | Heavy ink-colored serif, shorter and smaller than the masthead. |
| Example passages | Regular-weight serif with comfortable line length and leading. |
| Labels and annotations | Crisp sans serif with restrained letter spacing; section labels use uppercase consistently, while dialogue speaker labels are quieter and muted. Avoid tiny, widely spaced labels. |
| Body and controls | Readable sans serif, including supporting copy on mobile. |
| Decorative background title | An oversized, light-weight “Warplyn” wordmark behind the closing sections on Landing and Plans. Keep it faint, static, non-interactive, clipped within the section, and hidden from assistive technology. Foreground copy retains normal size and full contrast. |

Current sizing references are 64–104px for the desktop landing masthead, 40–64px on narrow screens, approximately 34–52px for major section headings, and 20px for the editing example's passages. These are tuning values, not dimensions to force onto translations.

Use shared color tokens. The title uses the dark brand role, currently `--color-brand-hover`, rather than a new teal value. Keep body text in ink or readable muted colors. Reserve diff colors for actual additions and removals. Verify contrast whenever a color changes.

Landing and Plans share a faint, static paper texture to give open backgrounds material without adding more containers. Keep it behind the main content, non-interactive, and quiet enough for normal text contrast. Solid tinted sections cover the texture and retain their role as section boundaries. Clip horizontal decorative overflow so screenshot entrances and the closing wordmark do not widen the page on narrow screens.

## Links, buttons, and disclosure

Download buttons share visible hover and keyboard-focus feedback: darken and lift slightly, then settle on activation. Keep focus outlines. Disable movement when reduced motion is requested.

Standalone secondary actions, including feature links, source links, and footer links, reveal a consistent underline on hover and keyboard focus. Links within prose, such as FAQ answers, retain visible underlines so they remain identifiable in a sentence. Navigation keeps its active-page or active-section indicator.

Standalone actions in the page body share dark brand text, 16px sans-serif type, a 600 weight, and no decorative arrows. Use the shared interaction styles rather than section-specific link typography. Group adjacent actions with a wrapping gap so they never read as one link. Footer and navigation links retain their own hierarchy.

Use native `details` and `summary` for the FAQ. Animate expansion and collapse where supported, fade the answer, and rotate the plus into a minus. Distinguish hover, keyboard focus, and the open state with the soft brand background and a restrained edge highlight. Unsupported browsers retain native toggling. Reduced motion uses an immediate state change.

Keep the Plans accordion close to its answer measure, currently a maximum of 720px. Answers fill the available inset width rather than leaving a wide empty strip inside the open background. Use compact row spacing, currently 16px summary block padding, while preserving the minimum 44px target. The shared disclosure draws the plus/minus icon; legacy FAQ text glyphs must not render alongside it. Check both open and closed states on Landing and Plans when changing these selectors.

## Motion and screenshot enlargement

Motion can be noticeable, but must not control the reader's pace. Do not add scroll hijacking, pinned walkthroughs, required playback, parallax, perspective tilt, or moving typography that obstructs reading.

All three product captures use reversible scroll-driven entrances, not timed animations triggered once. Share the progress mechanism while varying the movement:

- Grow from 82% to full size, rise from an 80px offset, and increase opacity from 0.55 to 1 while entering the viewport.
- The Editor notes detail rises from 56px and grows from 94% to full size. Revision History slides from an 80px horizontal offset without scaling. Both share the main capture's opacity progression.
- Spread the change across enough scrolling to be noticeable while the image is visible. A 95%–100% scale change was too subtle.
- Prefer the native view timeline. Use the existing JavaScript fallback when native support is absent, preserving normal scrolling.
- Keep a visible static image when animation is unavailable and an unanimated image for reduced motion.
- Indicate enlargement on hover and keyboard focus through the border and a restrained shadow.

All three captures use one native modal dialog with a short opening transition. Show the selected image with its own proportions and accessible description; fit it within the available width and height without forced minimum widths, stretching, cropping, or scrollbars. Small captures must not inherit the main capture's large-image sizing.

Use a quiet close icon with a localized accessible name and a minimum 44px target, rather than a prominent green action button. Preserve Escape dismissal, visible keyboard focus, and focus restoration to the specific screenshot link that opened the dialog. Keep the original full-image link for modified clicks and when JavaScript or dialog support is unavailable.

The numeric motion values are the current baseline. Adjust them through visual review and browser checks, not merely a computed-style assertion. Check early, middle, completed, and reversed scroll states, plus the fallback path.

## Implementation ownership

The Warplyn comparison row gains its sage background and dark teal heading as it enters the viewport, using the same reversible view timeline range as the editing panels. Body text stays ink throughout. Reduced motion and unsupported browsers show the finished highlight.

The editing example's Author panels shift right by 16px and the proposal left by 16px as each enters the viewport, reversing with scroll. Narrow screens use 6px. Keep all text visible; reduced motion and unsupported browsers retain static panels. This motion suggests the exchange without requiring playback.

The hero's illustrative manuscript turns from -1° to 1° and lifts 8px over the first 320px of page scrolling, reversing with scroll. Use a native root scroll timeline; reduced motion and unsupported browsers retain the static composition.

| Concern | Owner |
| --- | --- |
| Page structure | [landing template](../../../site/index.html), [Plans template](../../../site/plans.html) |
| Shared base styles and tokens | [site styles](../../../site/styles.css), [source tokens](../../../packages/web/src/design-tokens.css) copied by [asset build](../../../scripts/copy-site-assets.mjs) |
| Landing typography, hero details, caption, and editing dialogue | [editorial styles](../../../site/landing-editorial.css) |
| Capability hierarchy and shared diff highlights | [capability styles](../../../site/landing-capabilities.css) |
| Personal guidance, audience fit, and workflow comparison | [supporting-section styles](../../../site/landing-sections.css) |
| Privacy, providers, and closing layout | [closing styles](../../../site/landing-closing.css) |
| Shared decorative closing title | [wordmark styles](../../../site/closing-wordmark.css) |
| Shared paper background and decorative overflow | [public-page surface styles](../../../site/public-page-surface.css) |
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
5. Follow the [testing guide](../guides/testing.md) for applicable gates. Site checks include `npm run build:site`, `npm run check:site`, `node scripts/site-links.browser.mjs`, and the focused localization and screenshot tests under `scripts/`. The link check exercises source HTML and CSS at 1440, 768, 390, and 320px, including shared link styles, inline cost-link alignment, and disclosure inset and keyboard toggling. It does not establish a successful localized production build. Report applicable core, browser, and desktop results separately, including checks not run.

Trend articles are inspiration, not requirements. Adopt an effect only when it helps the composition or makes the product easier to understand. Do not recreate a generic template by combining fashionable type, cards, badges, and animation.
