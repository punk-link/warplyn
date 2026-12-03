---
description: "Keep AI editing costs manageable with focused requests, concise guidance, and provider usage checks."
---

# Spend less on AI editing

Start with one passage and a clear editorial goal. A smaller request can reduce the text sent and returned, while giving you a result that is easier to review. Keep enough context for the Assistant to preserve your meaning.

## Select the passage that needs work

Select a paragraph or scene before asking for a focused revision. For requests that need *Article* text, Warplyn sends the selection with up to 500 characters before it and 500 after it as read-only context. Without a selection, a request may include the whole *Article*. Check the Composer before sending.

For example, select Ana's description of the river at dusk and ask:

> Tighten this passage. Keep Ana's point of view and the quiet mood. Add no events or imagery.

Use a whole-*Article* review when the question needs the whole work, such as whether a chapter's structure supports its ending. Splitting every task into tiny requests can cause repeated context and follow-up requests that cost more overall.

## Ask for the result you need

Give one clear goal and the constraints that matter. For advice, ask for a short list of the most useful observations instead of an exhaustive critique. For a revision, ask to change only what serves the goal. A word limit can guide the visible answer, but it does not cap billed tokens or provider charges.

Review a useful *Proposal* before sending another request. You can edit proposed wording yourself in **Proposal Review**. Small manual corrections may be quicker than another generation. Writing, editing, and saving *Revisions* do not require AI requests.

## Keep reusable guidance concise

Use [Style Profile](style-profile.md) for your voice, [Skills](skills.md) for recurring tasks, and [Editor notes](writing-and-articles.md#keep-passage-guidance-in-editor-notes) for passage-specific intent. Remove repeated or conflicting instructions and examples that no longer help.

Saving guidance saves retyping; it does not make that guidance free to send. Relevant instructions and writing samples can contribute to request context. Keep the details that improve results rather than trimming instructions so far that you need repeated corrections.

## Try a lower-cost model on routine work

Our recommended starting point for everyday *Article* writing and revision is GPT-6 Luna, or a similarly affordable, fast, capable model from your preferred provider. Start there and assess the results on your own writing.

Compare supported models on the same short passage and editorial goal. Start with a lower-cost model for routine revisions. Use a more capable model when the task needs it or repeated attempts erase the saving. Compare the cost of getting a usable result, not just the price per token.

Choose models using [AI providers and models](providers.md). The **App model** handles helper tasks separately from your **Default model**, so consider its rates too. Available operations vary by model; price alone does not establish suitability for fact checks, translations, or complex revision.

## Check the provider's actual usage

Configure any available provider budget controls and alerts before experimenting. Send one focused request, then inspect usage in the provider account. Include input, output, any billed reasoning, and tool charges when comparing costs. Providers may report usage with a delay; check how their budget controls work.

Some providers offer cached-input discounts, but eligibility and rates vary. Do not assume repeated instructions are discounted. Check the provider's usage records. Warplyn does not show your provider bill or enforce spending limits.

Use the [dated cost example](choosing-a-writing-workflow.md#a-reproducible-cost-example) as a calculation template, then replace its assumptions with your usage. See [AI provider costs](provider-costs.md) for billing basics.

## Pricing references

Provider guidance checked December 3, 2026. [OpenAI's cost guidance](https://developers.openai.com/api/docs/guides/production-best-practices) and [Anthropic's pricing documentation](https://platform.claude.com/docs/en/about-claude/pricing) describe token pricing and cost considerations. Check current rates and your provider's billing terms before relying on a saving.
