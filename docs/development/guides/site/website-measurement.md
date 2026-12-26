# Website measurement

Production analytics respect [site preferences](../../../../site/analytics/analytics-preferences.mjs). Keep website evidence separate from desktop diagnostics and usage.

## Configure Analytics

- [Landing and Plans](../../../../site/analytics/analytics.mjs) and the [help theme](../../../../site/user-docs/.vitepress/theme/index.ts) start [Google Analytics](../../../../site/analytics/google-analytics.mjs) (`G-QWD5DZEQZG`). Verify page views and `download_clicked` in Realtime after deployment.
- Landing and Plans also start [PostHog](../../../../site/analytics/website-analytics.mjs) when `VITE_POSTHOG_PROJECT_KEY` is configured. Filter by `analyticsSource=website`. Check `$pageview` and `download_clicked` by `buttonLocation`.

## Review results

Both integrations count clicks to the [latest release](https://github.com/punk-link/warplyn/releases/latest). Avoid double-counting across providers or Google Enhanced Measurement outbound clicks. A release-page visit measures interest. It cannot establish a file download, installation or editorial result.

Compare source/medium and landing pages in Traffic acquisition and guide views in Pages and screens. Verify campaign attribution after deployment. Use channel-specific UTM values without personal data. Check search queries and impressions in webmaster tools.

GitHub release asset counts provide a separate measure of file downloads:

```powershell
gh release view v0.6.2 --json assets --jq '.assets[] | {name,downloadCount}'
```

Compare installer assets (`.exe` and `.deb`) separately from update packages. GitHub counts are cumulative download requests, not unique people or confirmed installations, and they cannot be attributed to individual website visits through this setup.
