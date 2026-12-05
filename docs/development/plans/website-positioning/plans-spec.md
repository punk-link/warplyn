# Plans specification and English copy

Purpose: explain the full starting cost without inventing a tariff system. Keep the existing free-card/provider-cost composition, native FAQ disclosures, licensing commitments, and closing download section. Copy below replaces the corresponding content in `site/plans.html` and its message catalogs. Preserve all existing FAQ subjects.

## P01 Introduction

Eyebrow: **Open source · No Warplyn account required**

Heading: **The workspace is free. AI costs are separate.**

> Everything currently in Warplyn is free to use. Warplyn will always remain open source under the MIT License. Features offered for free will stay free; optional extras may be paid.

Action **Download Warplyn** to `https://github.com/punk-link/warplyn/releases/latest`. Platform note **Windows and Linux · Downloads on GitHub**. Keep the promise intact rather than paraphrasing it into a promise that every future feature will be free.

## P02 Free offering

Heading: **Warplyn**. Price: **$0**. Supporting line: **All current app features. No Warplyn subscription required.**

| Group | Copy |
| --- | --- |
| Writing workspace | Write and organize Articles, recover Draft checkpoints, and keep Revision history. |
| Editorial control | Compare proposed wording, decide on changes, and apply accepted text as a new Revision. |
| Personal guidance | Configure Style Profile and save passage-specific Editor notes. |
| Reusable workflows | Use built-in Skills or create your own editorial instructions. |
| Editorial tools | Request revisions, style feedback, sourced Fact Checks, IT terminology checks, and linked translations with a compatible connected model. |
| Local ownership | Keep your workspace on your computer, create backups, and use the open-source code under the MIT License. |
| Model choice | Connect supported providers and choose models for your work. Provider usage is billed separately when applicable. |

Retain **Interface available in English and 10 more languages**. Actions **Start writing** to `/docs/getting-started.html#start-without-ai` and **Set up AI assistance** to `/docs/providers.html`. These are guides, not browser-app launch buttons.

## P03 Provider costs

Heading: **Your provider sets its own prices.**

> AI assistance is optional. To use it, you need internet access, a supported provider account with API access, an API key, and a compatible model. An API key lets Warplyn send requests through your provider account. Keep it private.
>
> The provider may charge for requests. You pay the provider, not Warplyn. Costs depend on the model, the text and context sent, and the output returned. Check current API terms and usage in your provider account before you begin.

Actions **How provider costs work** to `/docs/provider-costs.html`; **Connect a provider** to `/docs/providers.html`. Present this explanation next to the $0 offering, not solely inside a closed FAQ. No static model prices or suggested budget promises.

## P04 FAQ

| Question | Complete answer |
| --- | --- |
| Can I write without paying for AI? | Yes. You can write and organize Articles, save Revisions, and use local backups without an AI connection. AI assistance needs a connected provider, whose charges may apply. Start with the writing guide. |
| Do I need a paid Warplyn plan to use AI? | No. The current app includes its AI features for free. Your provider account needs API access and a compatible model. Warplyn does not bill you for requests. |
| What is an API key? | It is a private credential from your AI provider that lets Warplyn use that account for requests. Add it in Settings → AI assistant. Follow the provider setup guide and keep the key out of shared text and screenshots. |
| Does my ChatGPT or Claude subscription cover this? | A chat subscription may not include API usage. Check your provider's current API billing terms. Warplyn connects through an API key, not through your chat subscription. |
| Can one model cost less than another? | Yes. Providers and models have different rates, and a request's input, context, and output affect its cost. Compare current API rates and check whether the model supports your task. Warplyn does not show your provider's bill or enforce its spending limits. |
| Will free features ever become paid? | No. Features offered for free will stay free. Warplyn will always remain open source under the MIT License. Optional extras may be paid. No specific future paid offering is announced here. |
| Does Warplyn upload or sync my Articles? | No sync service is provided. Articles and Revision history are stored locally. When you request AI help, the relevant text and context are sent to your chosen provider. Its data policies apply. Read what AI requests include before sending sensitive text. |
| Can I use it for commercial writing? | The MIT License allows commercial use. Your writing remains yours. |
| Where can I get help? | Start with Getting Started or the user guide. For setup questions or problems, open an issue on GitHub. |

Link the first answer to `/docs/writing-and-articles.html`, API/setup answers to `/docs/providers.html`, cost answers to `/docs/provider-costs.html`, privacy to `/docs/editorial-assistant.html`, MIT to the existing repository LICENSE URL, and help to `/docs/getting-started.html`, `/docs/index.html`, and `https://github.com/punk-link/warplyn/issues`. Preserve accessible disclosure behavior and visible in-prose links.

## P05 Closing and metadata

Eyebrow: **No checkout to download**. Heading: **Start with your writing.**

> Begin without AI, or connect a provider when you want editorial help. The first-session guide takes you from installation to reviewing a proposed change.

Actions **Download Warplyn** to the release URL; **Get started** to `/docs/getting-started.html`; **Read the installation guide** to `/docs/installation.html`.

Title: **Plans | Warplyn**. Description and social description: **All current Warplyn features are free. Write without AI or connect a supported provider with separate API costs. Free features stay free.**
