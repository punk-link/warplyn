# Discoverability follow-up

Recheck deployment and account evidence before acting. The www HTTPS redirect (including path and query) and Search Console sitemap submission succeeded on 2026-11-06. Sitemap processing does not prove indexing.

## Publication and indexing

1. Verify the deployed [revision guide](https://warplyn.com/docs/revise-an-article-with-ai.html) returns the guide with HTTP 200 and appears in the current sitemap. The November check reached a homepage fallback. Resolve deployment issues before requesting indexing.
2. With authorized dashboard access, inspect the homepage, revision guide and `/docs/reviewing-articles.html` in Search Console. Record crawl status, selected canonical, indexing exclusions, sitemap processing and follow-up per URL. Check Bing separately. Keep private dashboard data out of evidence.
3. Check live positioning, metadata, GitHub social card and download destinations. Compare workflow traffic against the November baseline using [website measurement](../guides/site/website-measurement.md). Avoid inferring installations from clicks.
4. Review the [launch drafts](discoverability-launch-drafts.md) and current channel rules. Prepare a workflow demo. The maintainer chooses channels and explicitly authorizes posts or listings. Record approved URLs and feedback.

## Separate follow-ups

- **Warp** is the unrelated `punk-link/warp` project. After infrastructure recovery verify TLS, branding, privacy links, robots and sitemap independently. Preserve its name.
- **WinGet** unattended installation remains deferred by Author decision (2026-11-06). Direct installer checks passed but SmartScreen blocked the CLI path in run `42050473143`. Resume only after a signing or reputation decision or explicit approval of manual validation. Preserve protection and assertions. Recheck installation, upgrade, uninstall and profile retention in a disposable environment. The unauthorized catalog submission was closed. No CLA action is needed. Third-party interactions require separate authorization.
