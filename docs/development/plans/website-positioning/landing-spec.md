# Landing specification and English copy

Each numbered block below supplies final source copy. Quoted text and table cells under Copy are publishable. Instructions outside them describe implementation. Preserve the header, language switcher, footer destinations, privacy explanation, and existing anchor destinations `#features`, `#privacy`, and `#providers`. Keep actual app screenshots in help pages where they match; the landing page uses the static editorial example below. Use the [public-site design](../../ui/public-site-design.md).

## L01 Hero

Purpose: identify the category, outcome, and optional assistance. Replace the old motto with the workshop's clearer promise. Primary action downloads; secondary action jumps to the editorial example.

Copy:

> A writing app with a personal AI editor
>
> Better writing. Still yours.
>
> Write, revise, fact-check, and translate your Articles with AI when you want it. Review every proposed change, keep your own voice, and build an editorial workflow that works for you.
>
> Open source · Local-first · Windows and Linux
>
> The app is free. AI assistance needs a supported provider's API key; provider charges may apply.

Actions: **Download Warplyn** to `https://github.com/punk-link/warplyn/releases/latest`; **See how it works** to `#editorial-example`; **Understand the costs** to `/plans.html`. Keep the cost link quieter than the primary action, but readable. State the supported-provider API key requirement and platform near the actions.

## L02 Problem and reason to switch

Purpose: make the main alternative and its friction recognizable. Use short visual labels for copied passages, repeated instructions, and version tracking. Keep the message brief and continue directly into the example.

Copy:

> An editor and an AI chat leave work between them.
>
> Copy passages · Repeat instructions · Track versions
>
> Warplyn keeps your writing, reviewable edits, and revision history together.

No extra CTA.

## L03 Editorial example

Purpose: show the Author evaluating a substantive change, choosing it for a stated reason, accepting it into the Article, and retaining the prior Revision. This is an illustrative proposal, not a promised model response.

Copy, in reading order:

| Label | Copy |
| --- | --- |
| Eyebrow | An article in progress · AI in software development |
| Heading | A claim worth narrowing. |
| Context | An independent developer knows the subject and wants a clearer argument, not a new claim. |
| Editorial request | Keep the point. Don't add new evidence. |
| Original | Using agents makes existing software development processes meaningless. |
| Proposed | Using agents requires us to rethink existing software development processes. |
| Author's review | The rewrite softens my claim. I can't support “meaningless” without evidence, so I choose the narrower wording. |
| Decision | The Author accepts the change and chooses Apply. Revision 2 keeps the revised text; Revision 1 remains in history. |
| Caption | Illustrative proposal · generated wording varies |

Show Original and Proposed as a static comparison with clear labels. Do not imply the proposal has already been applied. Link to `/docs/reviewing-articles.html`. Keep actual application screenshots in detailed help where they match the described feature.

## L04 What you can do

Purpose: retain six capability groups and connect each to an Author result. Keep the copy concise and use the existing varied editorial hierarchy so the long page does not become a wall of same-weight text. Preserve the six groups and make revision easy to notice.

Heading: **Make the next pass count.** Intro: **Start with your ideas or a passage you want to improve. Ask for the help that fits the work.**

| Label | Heading | Body | Link label and destination |
| --- | --- | --- | --- |
| Draft | Find a starting point | Bring points, a premise, or an outline. Ask the Assistant to help shape them into a draft you can develop. | How the Assistant works → `/docs/editorial-assistant.html` |
| Revise | Make your meaning clearer | Work on flow, structure, or style. Compare proposed wording and apply the changes you choose. | Review proposed changes → `/docs/reviewing-articles.html` |
| Check | Look closer at claims | Read sourced Findings and their uncertainty before deciding what to change. Fact checking is advice, not a guarantee of accuracy. | About Fact Check → `/docs/fact-checking.html` |
| Translate | Reach another reader | Prepare a separate linked translation Article and review it without overwriting the original. | About translations → `/docs/translations.html` |
| Remember | Keep earlier work | Save Revisions and return to earlier writing without erasing the history that followed. Draft checkpoints help recover work in progress. | Backups and recovery → `/docs/backups-and-recovery.html` |
| Share | Prepare to publish | Check length guidance, then copy or export your writing to the platform you choose. You handle final publication. | Save your Article to a file → `/docs/article-files.html` |

Keep the six capability groups. The editorial comparison above is the single full before/after example; do not repeat it in the capability grid or introduce a seventh technical-tool grid.

## L05 Personalization

Purpose: explain recurring value. Present three short explanations with a compact visual relationship between voice, routine, and passage-specific intent.

Heading: **Make your editor yours.**

> Keep your voice, recurring tasks, and passage-specific intent ready for the next Article.

| Heading | Copy | Destination |
| --- | --- | --- |
| Style Profile | Set writing samples and rules for the voice you want to keep. | `/docs/style-profile.html` |
| Reusable Skills | Save editorial tasks you repeat across Articles. | `/docs/skills.html` |
| Editor notes | Keep passage-specific guidance beside the text. | `/docs/writing-and-articles.html#keep-passage-guidance-in-editor-notes` |

Show one combined example: a Style Profile rule (“Use direct, concise explanations”), a Skill procedure (“Define acronyms; flag unsupported claims. Add no evidence”), and a passage note (“Keep this passage under 150 words”). Explain that the next Article reuses the profile and Skill, while the word limit stays attached only to the selected passage. Authors configure this guidance; accepted edits do not train a model automatically.

Action **Make Warplyn yours** to `/docs/personal-editor.html`.

## L06 Audience and short scenarios

Purpose: identify independent Authors who regularly revise substantial writing, then show compact task examples. Avoid implying that the product fits everyone who writes.

Heading: **For people who write their own words.**

> If you return to longer Articles to sharpen an argument, clarify a technical explanation, or shape a story, keep your drafts and editorial work together.

| Heading | Copy |
| --- | --- |
| Articles & essays | Structure, clarity, and argument. |
| Technical writing | Clarify technical explanations. Check IT terminology with sourced Findings. |
| Creative writing | Language, atmosphere, and voice. |
| Multilingual writing | Independent, linked translations. |

> If you need shared live editing or complex page layout, plan to use another tool for that part of the work.

Action **Explore writing workflows** to `/docs/index.html#work-on-your-writing`. Technical terms are IT-scoped; do not broaden this to a verified terminology checker for every profession.

## L07 Ownership and model choice

Purpose: keep the existing local-first and provider sections accurate. Retain their anchors, current supported-provider names, and links. Avoid restating L02 as a separate Why Warplyn section; L02, L03, and L05 together supply that argument.

Privacy heading: **Your writing stays on your computer.**

> Your Articles, Draft checkpoints, and Revision history are stored locally. Warplyn provides no cloud sync service. When you request AI help, the relevant text and context go to your chosen provider. Its data policies apply.

Link **Understand data and recovery** to `/docs/backups-and-recovery.html` and **What AI requests include** to `/docs/editorial-assistant.html`.

Provider heading: **Choose a model that fits your work.**

> Connect a supported AI provider with your API key. Choose a model for the tasks and budget you have; available operations depend on its capabilities. AI requests need an internet connection, and provider charges may apply. You can write, save Revisions, and use local backups without an AI connection.

Retain names OpenAI, Anthropic, Google Gemini API, xAI Grok, DeepSeek, and OpenCode Zen. Supporting line: **OpenCode Zen also offers models from other vendors in its catalog. Availability and supported operations vary by model.**

Actions **Set up AI assistance** to `/docs/providers.html`; **Understand provider costs** to `/docs/provider-costs.html`. Keep open-source/MIT link in trust/footer copy. No new provider integration or local-model claim.

## L08 Start and closing

Purpose: show the minimum path, then offer a clear next action. Combine the short start route with the existing closing composition.

Heading: **Start with one passage.**

1. **Install Warplyn.** Download the Windows or Linux app and follow the installation guide.
2. **Choose how to begin.** Write without AI, or connect a supported provider and choose a model.
3. **Review one useful change.** Bring your own text, ask for a focused revision, and compare the proposal before applying accepted wording.

> You can set up Style Profile and reusable Skills after your first session.

Actions **Download Warplyn** to the release URL; **Get started** to `/docs/getting-started.html`; **See what's free** to `/plans.html`. Platform note: **Windows and Linux · Downloads on GitHub · No Warplyn account required**.

## Metadata

Title: **Warplyn | A writing workspace with optional AI assistance**

Description and social description: **Write and revise your Articles with an optional AI Editorial Assistant. Review changes and reuse your editorial guidance in an open-source, local-first workspace.**

Use the same factual description for structured data. Preserve canonical, alternate-language links, existing analytics behavior, and real social-image assets.
