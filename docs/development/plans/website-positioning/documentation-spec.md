# Documentation structure and English copy

Fenced examples use destination-relative links. In D05, convert specification links to sibling links when writing in `site/user-docs`. Existing detailed guides remain authoritative for their tasks. Use the exact control names in the [terminology reference](../../i18n/ui-terminology.md), and the [user-docs skill](../../../../.codex/skills/warplyn-user-docs/SKILL.md).

## D01 Entry page

Replace the body of `site/user-docs/index.md` with the following copy. Preserve `prev: false`. Description: "Install Warplyn, review your first AI edits, and build a personal editorial workflow with reusable guidance."

```md
# Warplyn user guide

Warplyn is a writing workspace with optional AI assistance. Start with your own text, review a proposed change, then save the guidance you want to use again.

## Discover Warplyn

New to Warplyn? See [what the workspace helps you do](/) and [what is free](/plans.html). Read [what to expect](what-to-expect.md) for supported writing, AI limits, and local storage.

## Get started

- [Get your first useful revision](getting-started.md)
- [Install Warplyn](installation.md)
- [Write without AI](getting-started.md#start-without-ai)
- [Connect AI assistance](providers.md)
- [Understand provider costs](provider-costs.md)
- [Revise an Article and review every change](revise-an-article-with-ai.md)
- [Moving from Skladno](migration.md)

## Work on your writing

- [Write and organize Articles](writing-and-articles.md)
- [Move writing into or out of Warplyn](article-files.md)
- [Ask the Editorial Assistant for help](editorial-assistant.md)
- [Review changes and recover earlier work](reviewing-articles.md)
- [Check factual claims and sources](fact-checking.md)
- [Check IT terminology](built-in-skills/check-technical-terms.md)
- [Prepare linked translations](translations.md)

## Make Warplyn yours

- [Build a personal editorial workflow](personal-editor.md)
- [Set voice and typography guidance in Style Profile](style-profile.md)
- [Choose built-in Skills](built-in-skills/index.md)
- [Create and manage reusable Skills](skills.md)
- [Keep guidance beside a passage](writing-and-articles.md#keep-passage-guidance-in-editor-notes)

## Reference and recovery

- [Application settings](application-settings.md)
- [AI providers and models](providers.md)
- [AI provider costs](provider-costs.md)
- [Backups and recovery](backups-and-recovery.md)
- [Desktop update recovery](update-recovery.md)
- [Share diagnostic and usage data](telemetry.md)
- [Request access to or deletion of your data](data-request.md)
- [Glossary](glossary.md)
```

Purpose: offer routes by intent without duplicating reference pages. Action: choose first-session guide or a specific task. Keep links as readable lists. Verify root website links against VitePress's `/docs/` base and localized equivalents.

## D02 New first-session page

Owner: `site/user-docs/getting-started.md`, public `/docs/getting-started.html`. Description: "Install Warplyn, connect optional AI assistance, and review your first proposed revision on your own writing."

Full English body:

```md
# Get your first useful revision

Start with a passage you have written and one thing you want to improve. You can write in Warplyn without AI. For this first editorial session, connect a supported provider and review one proposed revision.

## Install Warplyn

Follow [Install Warplyn](installation.md) for Windows or Linux. Download the installer from the official release page. Windows installers are unsigned; read the installation guide's explanation before continuing past a warning.

## Start without AI

Choose **New article** in the Library and paste a passage of your writing. Name the *Article*. You can also [load an Article from a file](article-files.md).

Warplyn saves a recoverable *Draft* checkpoint as you edit. Choose **Save revision** to keep a point in *Revision* history. A checkpoint and a saved *Revision* serve different purposes. You can keep writing without connecting a model.

## Connect optional AI assistance

You need internet access and an account with API access from a supported provider. Its API charges may be separate from a chat subscription. Read [AI provider costs](provider-costs.md) before sending requests.

Open **Settings** → **AI assistant**. Choose **Add an API key**, choose your provider, name the connection, and enter the private API key supplied by that provider. Refresh available models and choose a **Default model**. Follow [AI providers and models](providers.md) for connection checks, Linux keyring requirements, and the environment-variable option.

When you request AI help, the relevant text and context go to that provider. Local storage does not make an AI request local. Check the Composer's notice before sending sensitive writing.

If setup fails, check the connection and API access using the provider guide. You can return to writing while you resolve it.

## Ask for one focused revision

Open your *Article* and select a short passage. In the Composer, describe the improvement and what must remain. For The River at Dusk, try:

> Improve the flow while keeping Ana's point of view and the quiet mood. Do not add new events.

Adapt the request to your own text. Select **Send editorial request**. For a selection request that needs text, Warplyn includes the selected passage and up to 500 characters on either side as read-only context. Only the selected passage can be replaced. Read [Editorial Assistant](editorial-assistant.md) for request scope and privacy details.

You do not need a Style Profile or a custom Skill for this first session.

## Compare and decide

Open **Proposal Review** from the completed result. Compare **Original** and **Proposed**. Choose **Accept** or **Reject** for individual changes, and edit the proposed wording if needed. If Warplyn cannot safely split a *Proposal*, review it as a whole.

Choose **Apply** after deciding on every change. Accepted wording creates a new *Revision*. Rejecting all changes leaves the *Article* unchanged and creates no *Revision*. Opening a proposal or marking a decision alone does not change your writing.

For a walkthrough with screenshots, follow [Revise an Article with AI and review every change](revise-an-article-with-ai.md).

## Keep the result and try the next passage

Open **Revision History** to inspect saved versions. Restoring an earlier one adds another *Revision* and preserves the intervening history. Set up [backups](backups-and-recovery.md) to protect the workspace beyond this device.

Your first useful result is a change you have inspected and chosen to keep. If the proposal misses your intent, reject it or ask again with a narrower instruction. A failed or cancelled request leaves the *Article* unchanged. If a proposal becomes stale after another Revision, request a fresh one.

When you find yourself repeating instructions, [build a personal editorial workflow](personal-editor.md). Start with one preference or passage note; add reusable Skills when a procedure becomes useful across Articles.
```

Purpose: lead to an inspected, consciously applied edit rather than a tour of settings. Keep it as an ordered reading path; no onboarding wizard or desktop changes. Existing detailed revision guide remains the screenshot owner.

## D03 New personalization guide

Owner: `site/user-docs/personal-editor.md`, public `/docs/personal-editor.html`. Description: "Combine Style Profile, reusable Skills, and passage-specific Editor notes for editorial work you return to."

Full English body:

```md
# Build a personal editorial workflow

After your first revision, keep the instructions you expect to use again. Style Profile guides voice and style, Skills describe recurring tasks, and Editor notes keep guidance beside a particular passage. You choose and update this guidance; Warplyn does not automatically learn your preferences from accepted changes.

## Give the Assistant broader style guidance

Open **Style Profile** from the Article Library utility area. In **Manual rules**, add a preference you want to reuse, such as "Keep the narration close to Ana's point of view." You can also add selected writing samples in **Writing samples**. Choose **Rebuild profile** after changing samples or guidance to refresh detected characteristics.

Samples help describe your voice; explicit rules state what you want. Neither guarantees that a generated passage will preserve it. Read [Style Profile](style-profile.md) for sample selection, rebuilding, and typography rules.

## Keep a procedure as a Skill

Use [built-in Skills](built-in-skills/index.md) for common tasks. When you repeat a more specific procedure, ask the Assistant to create a reusable *Skill*. For example:

> Create a Skill called Quiet fiction line edit. Tighten Ana's sentences while preserving her point of view, the river setting, and the scene's events. Do not add details. Flag unclear passages instead.

Connect a provider before sending the request. The Assistant may ask for a missing detail. A created *Skill* is available for new requests and has its own local version history. Creating it does not change your *Article*. A Skill supplies instructions, not extra permissions. See [Create and manage Skills](skills.md) to revise, delete, or restore one.

## Put passage-specific guidance beside the text

Select the passage where Ana notices the boat. Choose **Add editor note…**, enter "Do not reveal the passenger's identity" in **Guidance for the Assistant**, and choose **Save note**.

Later, select that passage and ask for a revision. Check **Notes accompanying this request** in the Composer. Attached notes overlapping the selection accompany the operation; unrelated notes stay out. Notes are separate from the prose and excluded from copied and exported text.

If a note shows **Needs reattachment** after edits, attach it to the right passage before relying on it again. Follow [Editor notes](writing-and-articles.md#keep-passage-guidance-in-editor-notes) for those steps.

## Use the guidance together

For the next scene, keep the broader narration preference in Style Profile, reuse the line-edit Skill, and add only the scene-specific note. Select the passage and ask for a focused revision. Review the proposed wording as you did in [your first session](revise-an-article-with-ai.md).

The benefit is having the guidance ready for the next Article, rather than rewriting the same instructions each time. Check the result for meaning, voice, and details you want to preserve. Update guidance when it stops fitting your work.

## Add specialized checks when you need them

Once the revision workflow is familiar, try [Fact Check](fact-checking.md), [IT terminology checks](built-in-skills/check-technical-terms.md), or [linked translations](translations.md). These tasks need compatible models. Read their sources and limits, and review each language's writing separately.
```

Purpose: connect scopes with an actionable River example. Action: configure one piece of guidance, reuse it, review the output. Reuse existing screenshots only where they match the current UI; no new invented settings.

## D04 New expectations page

Owner: `site/user-docs/what-to-expect.md`, public `/docs/what-to-expect.html`. Description: "Understand Warplyn's writing workflow, AI limits, local storage, and publishing boundaries."

Full English body:

```md
# What to expect from Warplyn

Warplyn is a local-first writing workspace for individual Authors. An *Article* can be an essay, a chapter, a story, or a technical explanation. Use optional AI help to develop or revise the text, then inspect the result.

## Writing and formatting

The editor supports common text formatting and stores writing as Markdown. [Article files](article-files.md) explains loading and saving Markdown, HTML, DOCX, and RTF. Complex layouts, images, embedded objects, and some format-specific features may be simplified or omitted. Review imported writing before continuing. Use a page-layout tool when you need that work.

## Proposals and responsibility

AI-generated wording can miss your intent, change a detail, or weaken your voice. In [Proposal Review](reviewing-articles.md#review-a-proposal), compare the wording and apply accepted changes. Saved Revisions retain history. You remain responsible for the text you keep and publish.

## Checks and translations

[Fact Check](fact-checking.md) provides advisory Findings, sources, and uncertainty. Inspect source relevance and dates; a verdict does not prove a claim. [Check technical terms](built-in-skills/check-technical-terms.md) focuses on IT terminology and requires a model with sourced fact-checking support.

[Translations](translations.md) are separate linked Articles with their own Drafts and Revision history. Review the translation against its source before using it. A generated translation does not replace professional review where you need it.

## Storage and AI requests

Articles, Draft checkpoints, and Revision history are stored on your computer. Warplyn provides no cloud sync service or shared live editing workflow. Set up [backups](backups-and-recovery.md) to protect work if the device is lost or fails.

When you explicitly request AI help, the relevant text and context go to your chosen provider. Its data policies and API prices apply. Read [what requests include](editorial-assistant.md) and [provider costs](provider-costs.md) before connecting sensitive work. Writing, saving Revisions, and local backups can be used without an AI connection.

## Publication

Warplyn gives publishing length guidance and lets you copy or export text. It does not publish directly. Review the writing and complete publication on the platform you choose.

Ready to try it? [Start with one passage](getting-started.md), or return to the [user guide](index.md) for a specific task.
```

Purpose: explain decision-relevant limits in one destination. Action: decide whether it fits, then start. Keep detailed warnings in their existing task guides rather than copying them here.

## D05 Changes to existing guides and navigation

| Owner | Exact addition or change | Verification |
| --- | --- | --- |
| `installation.md`, After installation | Add: "For a first session on your own text, follow [Get your first useful revision](../../../../site/user-docs/getting-started.md). You can begin without AI." Retain setup and platform warnings. | Installation → first session works |
| `revise-an-article-with-ai.md`, end | Add: "Next, [save guidance for recurring work](../../../../site/user-docs/personal-editor.md), or return to [Getting Started](../../../../site/user-docs/getting-started.md)." Keep existing screenshots and review details. | First-result path has a next step |
| `style-profile.md`, introduction | Add: "For an example combining voice guidance with reusable tasks and passage notes, see [Build a personal editorial workflow](../../../../site/user-docs/personal-editor.md)." | Readers can distinguish scopes |
| `skills.md`, end | Add: "Combine reusable procedures with broader style guidance and passage-specific instructions in [a personal editorial workflow](../../../../site/user-docs/personal-editor.md)." | Reciprocal link |
| `writing-and-articles.md`, notes section | Add: "See [Build a personal editorial workflow](../../../../site/user-docs/personal-editor.md) for an example using notes, Style Profile, and Skills together." | Preserve existing notes anchor |
| `providers.md`, end | Add: "After setup, [review your first proposed revision](../../../../site/user-docs/getting-started.md#ask-for-one-focused-revision)." | Setup returns to useful work |
| `provider-costs.md`, chat billing tip | Retain cautious subscription wording. Add link labeled "Start without AI" to `getting-started.md#start-without-ai`. | No mandatory provider purchase |

Keep remaining guides unchanged unless fixing a contradiction required by these routes. Technical-author and regular-blogger examples belong on the landing; the help walkthroughs retain the River context. Existing Fact Check, terminology, and translation guides supply specialized workflow steps, so no new duplicate workflow pages are needed.

English sidebar owner: `site/user-docs/.vitepress/config.mts`. Put Get started, Install Warplyn, first revision walkthrough, and What to expect in a Getting started group. Keep migration accessible. Put Personal editorial workflow before Style Profile and Skills references. Retain every existing reference destination. Include the guide index in intentional previous/next navigation; preserve index `prev: false` and verify actual rendered order.

Localized navigation owner: `site/user-docs/.vitepress/locales.mjs`, which derives sidebar items from locale index lists. Preserve its parsing convention or update it with meaningful checks if prose entry content requires a change. Localize new guides, index entries, cross-links, titles, descriptions, and controls in all existing locales after the English content review. Do not ship English fallback text as completed translation.

Sitemap owner: `site/public/sitemap.xml`. Add the three new pages and their locale paths with the existing URL convention, preserving current URLs. Run the full site build before metadata verification. Check localized landing → localized docs → first session and back; do not rely only on sidebar presence.
