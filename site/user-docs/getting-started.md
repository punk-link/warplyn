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
