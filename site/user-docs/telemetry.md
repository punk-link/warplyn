---
description: "Learn what diagnostic and usage data Warplyn shares, what stays private, and how to turn sharing off in Settings."
---

# Share diagnostic and usage data

Warplyn's packaged Windows and Linux apps send pseudonymous reliability and usage events to PostHog Cloud in the United States (Virginia) when you enable sharing. Sharing is off by default. Please enable it to help us understand your experience and improve Warplyn. You can change your choice in **Settings** → **General** → **Privacy & diagnostics**.

Turning sharing off stops future collection and clears queued events and the local Telemetry ID. Turning it on later creates a new ID. Events already sent remain with the project.

Pending events are kept in the app's local profile so Warplyn can try sending them again when the connection returns. Events older than 24 hours are discarded when the app next checks the queue. Turning sharing off removes the queue.

[![Privacy and diagnostics settings showing the sharing toggle and Telemetry ID controls with the ID obscured.](/images/diagnostic-and-usage-data.png)](/images/diagnostic-and-usage-data.png)

*Privacy & diagnostics settings in the desktop app.*

## What Warplyn collects

Events cover:

- Configured provider and model identifiers are also shared after successful AI operations, only when sharing was enabled before the operation and remains enabled at completion. Assistant and Text Generation usage are reported separately. Model usage events contain no prompts, generated text, token counts, or Article or request IDs.
- completed or failed connection verification, without connection names or provider details
- app starts and safe startup, renderer, or child-process failure categories
- completed, failed, or cancelled AI operations and stages, including a failure category and HTTP status when available
- Assistant run outcomes, the type of result saved, the number of searches that found no available action, the step count, and the time spent on the run and its steps
- explicit *Proposal* reviews and aggregated *Draft* checkpoints
- backup and recovery outcomes

Events do not include *Article* text, prompts, AI responses, or API keys.

::: details Other event fields
Each event includes a desktop analytics source, schema version, application version, platform, architecture, operating system version, and timestamp. Event-specific fields are limited to known categories, non-negative counters, or bounded durations.

AI operation and stage events can include a random ID that links events from the same operation. It is separate from Article and request IDs.

Events do not include *Article* or *Revision* IDs or titles, environment variable values, file paths, URLs, raw errors, process exit details, or request and response bodies.
:::

## Request deletion

For access, correction, or other privacy requests, see [data requests](data-request.md).

1. In **Settings** → **General** → **Privacy & diagnostics**, select **Copy telemetry ID**.
2. Email the ID to [kirill.taran@punk.link](mailto:kirill.taran@punk.link) and request deletion.
3. Turn off **Share diagnostic and usage data**.

Copy the ID before turning sharing off. Turning it off clears the ID from your device. The project owner deletes the matching pseudonymous record and confirms by email.

## Website analytics

The landing and plans pages use PostHog to measure visits, referral and campaign information, and clicks on download links. PostHog download events include the button's location on the page. Google Analytics also records a `download_clicked` event when someone opens the latest release link from the landing page, plans page, or user guide. These clicks do not confirm a download or installation.

Website PostHog tracking uses no cookies or browser storage, creates no person profiles, and records no session replays or general click activity. PostHog estimates visitors using a server-generated hash. Website events remain separate from desktop Telemetry IDs, and the desktop sharing switch does not control website tracking.

The landing pages and user guide also use Google Analytics, which may use cookies to measure visits and traffic sources. If your browser sends Do Not Track or Global Privacy Control, the site skips both Google Analytics and PostHog tracking. The cookieless behavior described above applies to PostHog.
