---
description: "Install Warplyn, connect optional AI assistance, and review your first proposed revision on your own writing."
prev:
  text: "Guide index"
  link: "/"
next:
  text: "Install Warplyn"
  link: "/installation"
---

# Get your first useful revision

Choose a passage you have written and one thing you want to improve. You can write in Warplyn without AI. This guide shows how to connect a supported provider, request a revision, and review the suggested changes.

## Install Warplyn

Follow [Install Warplyn](installation.md) for Windows or Linux. Download the installer from the official release page. Windows installers are unsigned; read the installation guide's explanation before continuing past a warning.

## Start without AI

Choose **New article** in the Library and paste a passage of your writing. Name the *Article*. You can also [load an Article from a file](article-files.md).

Warplyn updates a recoverable *Draft* checkpoint as you edit. Choose **Save revision** when you want to keep a particular version in *Revision* history. The checkpoint helps you recover work in progress; saved *Revisions* let you return to earlier versions. Neither requires an AI connection.

## Connect optional AI assistance

Warplyn is free. To use AI, you connect it to a separate AI service, called a provider. An API connection lets Warplyn ask that service for help directly, instead of making you copy text into its chat website. You need internet access for these requests.

### New to AI providers? Start here

You only need one provider and one model for your first revision. The steps below use OpenAI as a concrete starting route; you can use another supported provider if you prefer. Leave Style Profile, Skills, and task-specific models for later. No programming or terminal commands are needed.

1. **Open an API account.** If you already have API access at a supported provider, use it. Otherwise, sign in or create an account at the [OpenAI API platform](https://platform.openai.com/). You do not need accounts with several services.
2. **Check billing before sending text.** Open [API billing](https://platform.openai.com/account/billing/overview) and check your available credits, current prices, and any payment requirement. A chat subscription may not include API usage; check whether your plan offers credits you need to activate. Set a small spending limit or usage alert if available; Warplyn does not enforce that limit. See [AI provider costs](provider-costs.md).
3. **Create an API key.** Open [API keys](https://platform.openai.com/api-keys) and create a key. This is a private access code, not your account password. Copy it for the next step. Do not paste it into an Article or an Assistant message.
4. **Connect it in Warplyn.** Open **Settings** → **AI assistant** → **Add an API key**. Choose the same provider, name the connection, and enter the key.
5. **Choose a first model.** Select **Refresh available models**, then choose a **Default model**. With OpenAI, start with **GPT-6 Luna** if it appears in your account's list ([model details and current price](https://developers.openai.com/api/docs/models/gpt-6-luna)). With another provider, choose a similarly inexpensive text model. Try a short revision before paying for a more capable model. Availability and supported operations vary by model.

An API key alone does not guarantee that the provider has enabled billing or access to a particular model. If a request fails, check those two things in your provider account first. For connection checks, Linux keyring requirements, and other setup options, use [AI providers and models](providers.md).

AI requests send the relevant text and context to your chosen provider, even though your Articles are stored locally. Read the Composer's notice before sending sensitive writing.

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

If a proposal misses your intent, reject it or ask again with a more specific instruction. Failed or cancelled requests leave the *Article* unchanged. If another Revision makes a proposal stale, request a new one.

When you find yourself repeating instructions, [build a personal editorial workflow](personal-editor.md). Start with one preference or passage note; add reusable Skills when a procedure becomes useful across Articles.
