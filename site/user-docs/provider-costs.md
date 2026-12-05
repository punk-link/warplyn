---
description: "Understand what affects AI request costs in Warplyn, how API billing works, and how to review your provider's usage charges."
---

# AI provider costs

AI assistance is optional. Warplyn does not bill you for requests. Your AI provider may charge you for requests Warplyn sends.

## What affects the cost

Your provider sets its own rates. A request's cost can depend on:

- the provider and model you choose
- how much *Article* text and instruction context the request includes
- how much text the model returns

Text around a short selection can help the model understand the passage. When your request needs *Article* text, Warplyn sends the selected passage and up to 500 characters on each side as read-only context, for a maximum of 1,000 extra characters. Only the selected text can be edited. Without a selection, the request may include the whole *Article* and relevant context. A narrower request can cost less, depending on provider rates.

::: tip API billing
A subscription to a provider's chat service may not include API use. Check the provider's current API pricing and billing terms before connecting a key.
:::

For routine work, such as smoothing a passage or making a focused revision, try a lower-cost model first. Use a more expensive model if the lower-cost model can’t handle the task.

## Check your usage

For practical ways to reduce request size and avoid unnecessary generations, see [Spend less on AI editing](reduce-ai-costs.md).

Review usage, charges, alerts, and spending limits in your provider's account. Warplyn does not show the provider's bill or enforce spending limits. Contact the provider about its billing, refunds, or account charges.

The model used for a request affects its cost. In **Settings** → **AI assistant**, choose a **Default model**, an **App model**, and models for specific tasks. See [AI providers and models](providers.md) to set them up.

::: tip You can work without AI
You can write and manage *Articles* without an AI connection. Editing, saving *Revisions*, and using local backups do not send AI requests.

[Start without AI](getting-started.md#start-without-ai) or connect a provider when you want help.
:::
